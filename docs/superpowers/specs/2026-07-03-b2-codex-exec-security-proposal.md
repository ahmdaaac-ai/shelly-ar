# b-2 `codex.exec` — セキュリティ設計提案（要 user sign-off）

**日付**: 2026-07-03
**状態**: 🟢 **ユーザー sign-off 済み（2026-07-03）→ 実装着手**。D1=既定 OFF・native-trust opt-in / D2=限定 egress 例外を受容（Codex→OpenAI のみ・他 host 不可・audit に unmediated 明示）。§6 のスコープで実装する。
**ブランチ**: `claude/work-handoff-2qb1xd`（HEAD `6a4ea5e8`）
**関連**: [2026-07-01-phase0-fs-exec-handoff.md](./2026-07-01-phase0-fs-exec-handoff.md) §B、DEFERRED.md「C-2 increment b-1」entry の (i)-(vi)

> **この文書は実装ではなく判断材料です。** b-2 は broker の「全 egress を mediate する」不変を構造的に変える capability 拡大なので、CLAUDE.md /goal §5「判断不能な設計分岐は手前で停止しメモ」に従い、着手前にユーザーの sign-off を求めます。**green を出すために実装を先行しません。**

---

## 1. これは何か / なぜ止まっているか

Phase 0 の strangler 移行（`.sh` 実行本体 → TS PlanSpec executor + capability broker）は、C-2 まで実機クローズ済み：

- **✅ 実機 PASS（build 1697）**: C-1（STOP-ALL / 起動契約）、C-2 (a) multi-step orchestration・(c) Obsidian mirror・(d) scheduled/unattended fail-closed、b-1 needsWeb ガード、inc4 source-registry。
- **🔴 残 = b-2 のみ**: legacy `.sh` は **unattended（アラーム発火）の research agent 用に web→Codex escalation を bake** している（`lib/agent-executor.ts:260-283`）。これを executor に移植しない限り、**C-3（`.sh` 退役）はできない**（今 `.sh` を消すと無人 research の web→Codex fallback を無音で失う）。

つまり **b-2 は Phase 0 の最後の実質ブロッカー**であり、その中身が「新しい egress 面の解錠」なのでユーザー判断が要る。

---

## 2. 核心の緊張：Codex spawn = broker が mediate できない egress hole

legacy `.sh` が焼く Codex 経路（HEAD 実装）：

```sh
# lib/agent-executor.ts:271-272 （bakeWebCodexLadder 内、web backend 失敗時）
if command -v codex >/dev/null 2>&1; then
  <codexExecCommand>
# lib/agent-executor.ts:2512 （codexExecCommand の実体）
  timeout "$TIMEOUT" codex exec "$(cat "$PROMPT_FILE")" > "$RESULT_FILE" 2>&1
```

**構造的事実**（Codex を動かす以上、回避不能）：

1. **egress は broker 外**: `codex exec` は自前で `api.openai.com` に TLS 接続する。broker（`http.request` allowlist）は**この egress を一切見ない・止められない**。broker の中心不変「エージェントの全 network effect は broker allowlist を通る」が、Codex が走る run では**成立しない**。
2. **auth も broker 外**: Codex は `~/.codex/auth.json` を自分で読む。broker の secret-by-reference（`SECRET-001`）は不関与＝この秘密は broker の redaction/host-binding の保護外。
3. **exec-wrapper が要る**: Codex は app-data ELF なので Knox sepolicy 上 `LD_PRELOAD=libexec_wrapper.so` 経由の exec が必要。一方 node leaf（executor/broker）は wrapper 不要どころか**付けると OpenSSL 破損でクラッシュ**（`374caacb`/`694dee87` で確定）。→ **Codex child にだけ wrapper を再付与し、node leaf には絶対付けない**という非対称を正しく実装する必要がある。

**結論**: b-2 は「broker が全 egress を mediate する」を**部分的に手放す**。手放し方を**構造で狭く封じる**のが本提案。

---

## 3. 守る不変（b-2 でも変えない）

- **secret-guard は常時ローカル**: secret に触れる run は cloud 不可（`MODEL-001` eligibility）。Codex escalation は **research collection（needsWeb・非 secret）に限定**。
- **node leaf に LD_PRELOAD を付けない**（executor/broker crash guard）。wrapper は Codex child spawn の時だけ。
- **legacy `.sh` は byte-preserve**（cutover まで）。b-2 は flag-gated で、既定 OFF なら現行経路は 1 byte も変わらない。
- **非 needsWeb agent は不変**: Codex 経路は `bakeWebCodexLadder`（= needsWeb かつ web ladder）でしか焼かれない。単発 local draft/notify には無関係。

---

## 4. 推奨設計

### 4.1 既定 fail-closed ＋ native trust arg での opt-in
- **無人（scheduled/unattended）の Codex escalation は既定 OFF**。executor は unattended run で Codex に落ちる経路を、native から渡る trust arg（例 `--trusted-codex-escalation 1`）が明示的に立っている時だけ有効化。arg 不在＝web backend 失敗時は **soft-fail のまま**（b-1 の needsWeb ガードと同じ挙動＝essay を draft せず run を error 終了）。
- **理由**: 「autonomous = local→Codex only, api-key fail-closed」不変を、ユーザーの明示 opt-in がある時だけ緩める。plan ファイル（app-private・single-uid 信頼だが untrusted 扱い）の `autonomous` フラグは信用しない（既存 native trust 境界の踏襲）。

### 4.2 専用 `codex.exec` broker op（curated allowlist に足さない）
- Codex 実行は broker の**新 op `--op codex.exec`** として隔離。`workspace.exec` の curated allowlist（`cat/ls/grep/printf/…`）には**足さない**（raw egress を伴う op を汎用 exec と混ぜない）。
- broker は `codex.exec` を受けると：LD_PRELOAD を **Codex child にだけ**再付与し `timeout codex exec <prompt-file>` を spawn、stdout/stderr を result file に capture、exit code を返す。**broker 自身（node）は wrapper 無しのまま。**
- prompt は file 経由（argv に載せない）＝現行 `.sh` の `PROMPT_FILE` 踏襲（`:2509-2510`）。

### 4.3 auth の所在（変えない）
- Codex は `~/.codex/auth.json` を**自読**。broker は auth に触れない。single-uid 端末なので同一 uid 内では読めるが、これは既存の `.sh` と同じ信頼モデル＝**b-2 で悪化しない**。

### 4.4 audit は「unmediated」を正直に記録
- broker は `codex.exec` の invocation を audit（agentId / timeout / exit / usage-limit→transient 分類）に残すが、**egress 自体は broker を通らない**ので audit エントリに `egress: "unmediated-codex"` と明示（「broker が見た」と誤読させない）。
- result file / audit / 通知に OpenAI キー・Bearer が出ないことを host test + 実機 grep で立証（既存の secret-non-leak テストを流用）。

### 4.5 schema v3
- `PLAN_SPEC_SCHEMA_VERSION` 2→3（`tool.type: 'codex'` or escalation フィールド追加）。TS + script asset + `AgentRuntime.CURRENT_PLAN_SPEC_VERSION` を lockstep。v2 on-disk plan は native gate で fail-closed→再 materialize で再生成（b-1 の v1→v2 と同じ）。

### 4.6 failure 分類は `.sh` parity
- `codexExecCommand`（`:2516-2519`）の挙動を移植：exit≠0→`mark_http_failure`、usage-limit/rate-limit/429 検出→transient(23)。web→Codex ladder（`:266-283`）の「web 失敗時のみ Codex、Codex も no-URL なら fail-closed（`:276-278`）」を保つ。

---

## 5. ユーザー sign-off が要る判断点

| # | 判断 | 推奨 | 影響 |
|---|------|------|------|
| **D1** | 無人（アラーム発火）で Codex escalation を許すか | **既定 OFF・native trust arg で opt-in**（§4.1） | 許さない＝無人 research は web backend 失敗時に soft-fail 止まり。C-3 は「無人 Codex は非対応」として `.sh` 退役可 |
| **D2** | broker-unmediated な OpenAI egress を、文書化された限定例外として受け入れるか | **受け入れ（Codex→OpenAI のみ・他 host 不可・§4.4 で audit 明示）** | 受け入れない＝b-2 を ship しない＝**C-3 恒久保留**（`.sh` を無人 research 用に残し続ける） |
| **D3** | Codex auth の所在 | **`~/.codex/auth.json` 自読・broker 不関与（現状維持）** | 変更なし＝b-2 で悪化しない |
| **D4** | schema v3 ＋ native trust arg の形 | §4.5 / §4.1 の shape | 実装詳細（sign-off 後に確定） |

**最小リスク経路（推奨の組み合わせ）**: D1=OFF 既定＋opt-in / D2=限定例外を受容 / D3=現状維持 / D4=v3。これなら **flag OFF で現行 byte-preserve**、opt-in した時だけ「無人・needsWeb・非 secret の research が web 失敗時に Codex へ」＝解錠面が最小。

**代替（保守）**: D2=受け入れない場合、b-2 は実装せず **C-3 を恒久保留**（`.sh` を無人 research 専用に温存）。executor は attended/local/draft/notify/webhook/cli を担い、無人 research の web→Codex だけ `.sh` に残す「二重経路」を許容する判断もあり得る。

---

## 6. 実装スコープ（sign-off 後）

1. `scripts/shelly-capability-broker.js`（＋asset mirror）: `--op codex.exec` 追加。Codex child にだけ LD_PRELOAD 再付与、node は wrapper 無し維持。prompt file 経由、result capture、exit/transient 分類、audit に `egress:unmediated-codex`。
2. `lib/agent-plan-spec.ts` + executor: schema v3、escalation trust フィールド、web→Codex ladder（`:266-283` parity）を executor に移植。unattended は native trust arg 不在で fail-closed（§4.1）。
3. `AgentRuntime.kt`: `--trusted-codex-escalation` arg を、agent card から native が再検証した条件でのみ立てる。
4. parity test: `.sh` codex ladder ↔ executor codex path の挙動固定（no-URL fail-closed 両側、usage-limit→transient、secret-non-leak）。
5. **実機 verify**: 直接ハーネス方式で `codex.exec` op を app-uid 実行（Codex 実 spawn は quota 依存なので、まず「web 失敗→native arg OFF で soft-fail」「arg ON で codex.exec 到達（mock codex で exit 経路）」を立証、実 Codex end-to-end は quota 明け）。
6. **C-3**: 上記緑後に `.sh` 退役（strangler 完了）。

---

## 7. 変えないもの（再掲・安全の背骨）

- legacy `.sh` byte-preserve（cutover まで）／flag OFF で現行経路不変
- secret-guard 常時ローカル／Codex は needsWeb・非 secret research 限定
- node leaf に LD_PRELOAD 非付与（Codex child のみ wrapper）
- plan の `autonomous` を信用せず native trust 境界で判定
- broker audit は redacted・unmediated egress を正直にラベル

---

**次アクション**: 上記 §5 の D1/D2（＋D3/D4 確認）にユーザーが sign-off したら、§6 のスコープで実装に着手する。sign-off 前は着手しない。
