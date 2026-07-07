# Shelly — Deferred feature tracker

**これは後回しリストの唯一の真実の情報源です。**
**過去の不整合 (機能取りこぼし、README との乖離) を繰り返さないためのトラッキング装置。**

## 使い方

- スモークテスト / レビュー / 開発中に「後回し」判定したものは**全部ここに追加**する
- 判断理由 (Why not now) を必ず書く。後から読んだ自分が「なぜ?」で迷わないように
- 優先度は **P0 (次リリースのブロッカー) / P1 (次リリース推奨) / P2 (2 リリース先) / P3 (長期)**
- 完了したら行を削除するのではなく **✅ + 完了コミット SHA** を先頭に付ける (履歴を残す)
- MEMORY.md や README.md に反映すべきものは **`→ sync:`** で明記
- 新しい項目を追加するときは `## History` に日付 + 誰が気付いたか 1 行メモ

---

## 🟢 現状サマリ (2026-05-14、v5.3.1 release surface)

**リリース判断**: Claude Code CLI / Codex CLI を正式対応、Gemini CLI は Experimental に降格。AI Pane / background agents は Gemini API / Cerebras / Groq / Perplexity / OpenAI-compatible local などの明示的 API provider 経路で提供する。Claude Code subscription/CLI を hidden background worker として使わない。

| Surface | 状態 | メモ |
|---|---|---|
| **Claude Code CLI** | ✅ Supported | foreground Terminal pane でユーザーが直接操作。home trust/onboarding と credential mode は実機確認済み。 |
| **Codex CLI** | ✅ Supported | bare `codex` が `~/.codex/auth.json` を検証し、必要なら `codex-login --open` の device-code auth に誘導。`codex-exec 0.130.0` / GPT-5.5 で実機確認。 |
| **AI Pane / background** | ✅ Supported via APIs | Gemini API / Cerebras / Groq / Perplexity / local/OpenAI-compatible。Claude Code subscription automation は無効。 |
| **Gemini API** | ✅ Supported | API key 設定時の AI Pane/background route として残す。 |
| **Gemini CLI** | ⚠ Experimental | `gemini --version` は通るが、0.42.x TUI blank / slow rendering / shell tool signal 11 が残るため Worktrees / Quick Launch から除外。 |

**次セッションの必読**: `docs/superpowers/specs/2026-05-14-release-cli-surface-handoff.md`

### 🔭 Vision — Fork-first plugin ecosystem + ③ capability ladder

**優先度**: P2（ビジョン）／ ③ ラダーの実装は P1
**状態**: 方針合意（2026-06-23 のユーザーとの設計対話）。③a（ローカル ctx fit）は着地済み（commit 0202380, branch `claude/work-handoff-2qb1xd`）。→ sync: README（最終的に「fork-first 文化」を README に反映）

**コア文化（採用方針）**:
- 本家 repo はクリーンに保つ。各ユーザーは**フォークして自分専用の自律エージェントを自由に構築**し、**自分の GitHub アカウントでビルド**（本家に影響なし）。
- 良いアイデア・便利機能は **PR で本家が積極採用**。「どんどんフォークして、面白い機能は PR して」という OSS 文化を README で明言する。
- フォーカーの摩擦は「公式アプデ追従（rebase）」と「署名キー別＝横並びインストール」のみ。**機能を skill/agent/script/MCP（＝データ/プラグイン）として足せば追加ファイルなので衝突せず、公式アプデを無痛で生き延びる**。→ 拡張面を一級市民にするほどこの摩擦が消える。

**2 つの拡張ティア**:
- **Tier 1（リビルド不要・現実的）**: skill（`91_Agent_Skills`）/ agent（`~/.shelly/agents`）/ workflow / shell script として機能追加。動作中アプリがその場でロード。Codex 端末同梱でオンデバイス生成可。業務ロジック系はほぼこれで足りる。
- **Tier 2（アプリ本体改造）**: 新ネイティブ/UI は Shelly ソース編集 → **APK 再ビルド必須**。端末で APK はビルド不可（gradle/SDK 無し）なので fork → push → GitHub Actions → install の経路（＝今のこのワークフロー）。fork/branch で本家から隔離、明示 merge まで本家不変。

**Conversational feature authoring（対話で仕様）**: タスクが既存テンプレに収まらないとき、承認カードの代わりに「こんな仕組みでどうですか?」と**設計対話モード**に入り、やり取りで spec 確定 → Tier 1 でその場生成。orchestration / confirm カードの延長で実装可。

**③ capability ladder（実装中、P1）**: `0.8B → 2B → 4B → Cerebras → Groq → Codex(最終)`。無料が足りない/在庫無しで上段へ、429（最初から or 作業中）で Codex 昇格しクォータ温存。学術→Perplexity / 画像→Gemini はドメイン例外。autonomous（無人）は既定 `local→Codex(OAuth)` に絞る（キー課金 backend は fail-closed、secret-guard 常時）。Codex 終端制限時は success 偽装せず「◯時間後解除」を明示通知。
- ③a ✅: ローカル ctx 1024→8192/4096 + 注入文脈の tier-aware cap（commit 0202380）。
- ③b: Cerebras/Groq を agent backend 追加（無料枠内）+ 429/不通の escalation + 終端通知。
- ③c: ① インライン `[ローカル]`/`[Codex]` ピン（manual-pin guard 接続）+ ドメインルート + 小キズ（失敗通知の生 ID / fallback の success 偽装）。
- ゴール例（受け入れテストの北極星）: 「毎週月/金、STEAM×AI の最新論文を Perplexity で検索 → 1 次ソース+要約を Obsidian の日付フォルダへ → X 文字数制限内に再要約」が**完全無人で回る**。**残る解錠は全て実装着地（2026-06-24, branch claude/work-handoff-2qb1xd）**: 自律クラウド opt-in=N1(105fda3) / Vault 内保存の自動承認=N2(b08a608) / 複数曜日スケジュール=N4(c80bb04) / 日付フォルダ出力テンプレ=N4(fa10617) / web-mandatory routing(203428c) / orchestration 昇格=N3(8fb8926)。**残るは実機 end-to-end 検証（web quota 明け待ち）と N1 スケジュール .sh のクラウド完全無人化 follow-up のみ**。

### 🧭 L1/L2 Capability Catalog — Android 版 Hermes ロードマップ（正典・実装ゲート）

**優先度**: Phase 0 = **P0**（着手中の次実装）／Phase 1 = P1 ／ Phase 2–3 = P2 ／ Phase 4–5 = P3
**状態**: 確定カタログ push 済み（spec `docs/superpowers/specs/2026-07-01-l1-l2-capability-catalog.md`、commit `9331604a`、branch `claude/work-handoff-2qb1xd`）。6 ソース（内部エージェント3体＋外部 GPT/Claude/Codex）統合。Codex が HEAD `580f5fa0` を実読して現状照合済み。→ sync: README（達成窓口・構造的な壁を Status 表に反映）

**設計の単一の真実は spec 側**。ここは進捗トラッキングのみ。

- **Phase 0 — 床/substrate（P0・〜14pd・L1 追加なし）**: `.sh` 実行本体 → TS PlanSpec executor / broker-first 化（P0 の穴。Scheduler の Alarm→FGS 配線は完成済み） → `CAP-001 capability.envelope`（grant/consent/budget/loop/audit/taint 骨格/署名） → `SECRET-001 secret.invoke`（secret-by-reference、`.env` raw secret 縮小） → `HTTP-001 http.request`＋egress allowlist → `FS-001 scoped.fs`（workspace 越境バグの構造修正） → `EXEC-001` を command template/cwd jail/timeout/secret-env 禁止に制限。**ここが済むまで planner/skill 自動登録に進まない。**
  - **G0-1〜G0-3 コード着地（flag-gated OFF、実装＋単体テスト＋エージェントレビュー済み、実機検証待ち）**: strangler seam を egress choke point（`http_post_json`）に導入。`SHELLY_CAP_BROKER=1` で opt-in、既定 OFF＝既存経路は byte-preserve（回帰ゲート）。
    - `lib/capability-envelope.ts`（純粋コア＝allowlist / auth-ref の**host-binding** / taint 構造ルール §4.3 / budget / redacted audit）＋ `scripts/shelly-capability-broker.js`（node broker、asset ミラー＋parity test）。broker は `.env` を**自身で**読んで `auth_ref`→ヘッダを解決（`.sh` が生 `Bearer $KEY` を組まない＝argv/child-environ から秘密を除去。※ `.env` は config のため依然 source されるが `set -a` 無し・非 export なので shell 変数どまり＝子 environ に載らない。ptrace 級の同一 uid リークのみ残る＝spec §6 の構造限界）。CAP-001 budget は fail-closed、audit は `~/.shelly/agents/audits/<id>-agent-driver-audit.jsonl` に redacted で残る。version gate 10→11（TS/kt/テスト同期）。テスト 34 緑（envelope 17 / broker 6 / parity 3 / wiring 8、`bash -n` パース検証込み）。commit `<pending>`。
    - **既知スコープ/後回し（P1 follow-up）**: (a) SECRET-001 は**部分適用**＝broker は argv/child-environ から秘密を外すが `.env` の source は残す（config 依存）。完全 de-source（broker が config も解決）は次段。(b) 非 allowlist host は v1 では**承認 UI 無しで fail-closed ブロック**（`approve` 判定＝exit 41、webhook のみ既存 action 承認後 `SHELLY_CAP_APPROVED=1` で通す）。mid-run egress の対話承認（nonce/host 束縛）は follow-up＝Finding #6 の `--approved` を per-request 署名束縛に。(c) policy-deny/budget は失敗ログ上「backend error」に見える（audit には `decision`/`signals` が残るので判別可）＝診断改善は後回し。(d) budget は再送（retry×escalation）を実 egress として個別カウント（意図的）＝大規模 orchestration では 40 上限に注意。
    - **✅ 実機検証（セキュリティ核心、build 1659 / commit 996f2d73 で PASS）**: broker を端末の bionic node v24 で直接実行し、adb 経由で `/sdcard` の audit を裏取り。host-binding HARD-deny（exit 40、perplexity ref→evil host）/ 非allowlist fail-closed（exit 41）/ budget fail-closed（exit 42、40/40）/ loopback allow 判定 / **実 perplexity キー（53B）を解決・注入・送信（実 400 応答＝認証成功）しつつ out/err/audit のどこにも鍵値が出ない**＝SECRET-001 の決定的証明。audit は redacted・query string drop を確認。
    - **✅ FS-001 / EXEC-001 実装＋実機 VERIFIED（build 1661 / commit `78959cf1` / Actions run `28518401835`）**: `docs/superpowers/specs/2026-07-01-phase0-fs-exec-handoff.md` §A を着地。`fs.read|write|list|search` と curated `workspace.exec` を broker `--op` に追加し、agent driver は `SHELLY_CAP_FS=1` / `SHELLY_CAP_EXEC=1` 時のみ broker 経由、OFF は legacy byte-preserve。Claude Code 再レビューで F1 dangling symlink ROOT 越境は CLOSED（live PoC A-D 確認）、F2 legacy exec 出力回帰は RESOLVED、判定 APPROVE 相当。GitHub Actions quality/build PASS、APK asset broker はローカル script と byte-identical、実機 install `versionCode=1661`。app-uid Shelly Terminal で `/sdcard/shelly-phase0-fs-exec-verify/20260701-223500/report.txt` が `RESULT PASS`（pass=13 fail=0 skip=1）: in-root write allow / outside write deny / symlink outside deny / secret-env strip / curated cat allow / outside cat deny no leak / shell expansion deny / command-file outside deny / timeout / redacted audit 9 lines を確認。STOP-ALL 補助チェックは app-shell `am start-foreground-service` が non-export service 起動不可のため SKIP、breach file 非生成。
    - **🟡 PlanSpec executor canary 実装＋CC 再レビュー APPROVE 相当（commits `aedef141` → F1/F2 fix `8cea7d28` → unattended hardening `c1ef1ce1` → webhook/cli parity `dc4a1b62` → action hardening `984b888f` / 実機 verify 待ち）**: `docs/superpowers/specs/2026-07-01-phase0-fs-exec-handoff.md` §B の B-1/B-2 最小 slice として、既存 `.sh` 経路を温存したまま `lib/agent-plan-spec.ts` と `scripts/shelly-plan-executor.js`（APK asset mirror＋HomeInitializer 展開）を追加。`SHELLY_PLAN_EXECUTOR=1` かつ `SHELLY_PLAN_EXECUTOR_AGENT_ID=<id>` の canary agent だけ `AgentRuntime` が `.sh` を source せず node executor を起動し、plan/executor/broker/schema 不在は `.sh` fallback せず fail-closed。HTTP/FS/EXEC effects は capability broker 経由、PlanSpec は raw secret を持たず `authRef`＋broker `--secret-env-file` のみ。CC レビューで BLOCKING F1（symlink `outputDir` を root に昇格して外部 write）と F2（`plan.agent.autonomous` 改竄で approval skip）は、`outputDir` root 追加削除＋draft/notify の常時 approval request 化で CLOSED。`c1ef1ce1` で scheduled/unattended は native が agent card から再検証した local + draft/notify のみ事前許可し、それ以外はモデル IO 前に fail-closed。併せて native/JS の agentId 二重照合、`plan.paths.home` fallback 撤去、preview/approval/log/notification redaction を固定。`dc4a1b62` で webhook action（承認後 `http.request --approved 1`）と cli action（承認後 `workspace.exec`）を PlanSpec に移植し、`984b888f` で executor-side CLI CRITICAL safety 再計算と webhook approval `payloadPath` basename 化を追加。unattended では引き続き pre-IO fail-closed。ローカル検証: `pnpm check` PASS、`pnpm test -- --runInBand` PASS（49 suites / 583 tests）、`node --check` script+asset PASS、asset `cmp` PASS、`git diff --check` PASS。**🟢 実機 §4 verify（安全コア）着地 + 実バグ1件修正（2026-07-02, build 1666）**: app-uid の直叩きハーネスで executor 経路を実機検証し **8/8 PASS**（asset-sha=reviewed バイト / local+draft が broker http.request+scoped.fs で draft 生成・Bearer 無し / symlink outputDir は declared roots 外として deny・外部 write ゼロ / SAFE 偽装 `rm -rf /` を承認前 block・workspace.exec 不発 / unattended 改竄 cloud を pre-IO skip・鍵消費ゼロ / broker 不在 fail-closed=48 / 全 log/audit に鍵・Bearer 漏洩ゼロ）。**発見した実機バグ**: `childEnv` が broker の bionic node に `LD_PRELOAD=libexec_wrapper.so` を渡し、node の OpenSSL 設定読込が壊れて（openssl.cnf を `BIO_new_file:Bad file descriptor`）broker が起動時クラッシュ→全 broker 操作失敗。実機で「LD_PRELOAD 有→クラッシュ / 無→成功」を立証し、`childEnv` で `delete env.LD_PRELOAD`（broker は workspace.exec を純 node 実装し外部 exec しない＝wrapper 不要）。**fix `694dee87` は review ブランチ `cc/phase0-fs-exec` に push、CC レビュー待ち**。
    **残ゲート**: (a) CC APPROVE→`claude/work-handoff-2qb1xd` ff→本ビルドで override 無し（installed executor）の 8/8 再確認、(b) Part B＝実エージェント RUN での native→executor 統合（承認カード・完了通知・スケジュール発火・STOP-ALL 中 RUN 拒否）、(c) `.sh` parity は未達（multi-step/web→Codex ladder/Obsidian mirror/scheduled fire 等は未移植）。
    - **PlanSpec §B 残作業（P0 / canary 拡大前の必須 hardening）**: (a) ✅ autonomous-unattended fail-closed / native trusted low-risk action 判定は `c1ef1ce1` で着地（plan 自身の `autonomous` は信用せず、unattended では local + draft/notify 以外をモデル IO 前に skip）。(b) ✅ webhook/cli action parity first slice は `dc4a1b62` で着地（webhook は承認後 broker `http.request --approved 1`、cli は承認後 broker `workspace.exec`、unattended は拒否）。**CLI は意図的に curated-only**（`workspace.exec` allowlist 内の `cat/ls/grep/printf/env/pwd/sleep/true/false` 等のみ）で、legacy `.sh` の raw `bash -lc` 完全 parity ではない。これは Phase 0 security boundary として維持し、raw shell parity は capability 拡張・署名付き approval 後に別途判断する。(c) `.sh` parity 未達分（multi-step orchestration、web→Codex ladder、Obsidian mirror、scheduled fire、細かい result/notification parity）を B-2/B-3 で順次移植し、既存 `.sh` は緑のまま strangler で退役する。(d) F3–F6 hardening first pass は `c1ef1ce1` で CLOSED（keyed API 消費は local-only trust、untrusted `plan.paths.home` fallback 撤去、native agentId 再検証、model preview redaction）。将来の canary 拡大前に plan 完全性/署名で native trust 境界をさらに固める。(e) schedule path の不変条件: unattended 判定は interval/cron extras に依存するため、新しい RUN_AGENT PendingIntent 経路を追加する場合は extras forwarding を必須にする。extras 欠落は attended 扱いになり、手動 cloud canary と同じ「承認前モデル IO」へ戻り得る。(f) agent registry / plan 完全性は現状 app-private single-uid 信頼。悪用範囲は local-only + scoped-root に封じているが、canary 拡大前に署名または native route 再計算を検討する。(g) ✅ webhook/cli follow-up hardening は `984b888f` で着地: executor は PlanSpec の `safety` を信じ切らず実行直前に CRITICAL command pattern を再計算し、CRITICAL は approval request 作成前・`workspace.exec` 前に block。webhook approval request の `payloadPath` は app-private 絶対パスを出さず basename のみ表示する。(h) I-b（non-blocking）: webhook URL path が broker audit に残り得るため、host/status/decision は維持しつつ path を drop/hash/redact する hardening を将来検討する。query は既に drop 済み。
    - **FS-001 future hardening（P2 / non-blocking）**: 最終コンポーネントは `O_NOFOLLOW`＋直前 reclassify で守るが、中間ディレクトリを classify 後・open 前に symlink へ差し替える理論上の TOCTOU は残る。単一 uid 端末では成立困難で本変更の退行ではないため Phase 0 では許容。将来 `openat2(RESOLVE_BENEATH)` 相当、または fd ベース walk / open 後 realpath 再検証で潰す候補。
    - **✅ full-agent 統合も実機 VERIFIED（build 1659）**: `.env` に `SHELLY_CAP_BROKER='1'` を置き、非自律エージェント（RAG 調査タスク、Auto→Gemini grounded に routing）を app UI から RUN。監査 `agent-mr1twxa6-agent-driver-audit.jsonl` に `{"kind":"http.request","host":"generativelanguage.googleapis.com","authRef":"gemini","decision":"allow","status":200,"ok":true}` が記録＝**call-site 条件分岐→`http_post_json` broker 分岐が実 RUN で発火し、Gemini キーを by-reference で解決・認証成功（200）**、監査に鍵値・raw Bearer なし（`AIza`/`Bearer` grep 0 件）。実結果も生成・完了（回帰ゼロ）。これで **G0-1/2/3 のセキュリティ核心＋full-agent 統合が実機グリーン**。※既存 on-disk `run-agent-*.sh` は再生成まで v10（version gate は設計通り作動）。
    - **🟢 実機 §4 verify batch 2 — native→executor 本番経路の実 RUN で device-only バグ2件を発見・修正（2026-07-03, build 1697）**: canary（local+draft）を app RUN NOW し `AgentRuntime.runPlanAgent` 経路を実機検証。**(1) executor 起動クラッシュ**: AgentRuntime が `linker64 $libDir/node executor.js` 起動時に `shelly-exec.c` の global `LD_PRELOAD=libexec_wrapper.so` を継承 → bionic node の fs/open インターポーザ破損で **entry module 読込時 SIGABRT（rc=134、`node::ReadFileSync` の `uv_fs_close` assertion；OpenSSL config 読込 `BIO_new_file:Bad file descriptor` の変種も）** → executor 経路が実機で 100% 不動。前回の broker childEnv fix（`694dee87`）だけでは不十分で **executor 自身の起動にも unset が必要**と判明。fix `374caacb`（AgentRuntime で `&& unset LD_PRELOAD && /system/bin/linker64`、実機 A/B で rc134→0 を probe 立証）。**ホストのハーネスは executor に LD_PRELOAD を継承させないので構造的に再現不能＝真の device-only バグ**。**(2) budget 未リセット**: executor 経路が per-run で CAP budget ファイルを reset せず（`.sh` は run 開始時に `rm -f cap-budget`）→ 初回 run から10分後に全 run が rc=42「wall-time budget exhausted」。fix `418cefeb`（`acquireLock` 直後に `fs.rmSync(cap-budget-<id>.json)`）。両 fix はプッシュ前レビュー APPROVE（no blocking）・両ブランチ push・緑ビルド・端末 install 済み。実機で **executor がクラッシュせず broker まで完走**し、CAP-001 が budget/接続を正しく enforce（修正前 rc=42 → 修正後 rc=23 ECONNREFUSED＝local LLM 未起動の正直なエラー）を確認。**残（follow-up）**: (a) green draft（executor が draft 生成まで完走）は端末側セットアップ待ち＝canary の `LOCAL_LLM_URL` はユーザー設定の 18080 ズレ（コード既定＆AI ペインは 8080）を 8080 に合わせ、かつ実 llama-server 起動が必要。(b) ✅ `plan-executor-orchestration.test.ts` の CI フレーキーを CC 側で安定化（commit `cc0d80f17`）。真因は loopback race ではなく **spawn 子プロセスの `pipe` stdout/stderr を drain していない**こと＝出力が ~64KB の OS パイプバッファを超えると子が write でブロック→exit せず `close` 不発→suite が timeout までハング（出力量依存の間欠失敗）。修正: stdout/stderr を drain（診断用に保持）＋20s safety kill で fail-fast、mock LLM handler の `JSON.parse` を try/catch 化し不正 body に必ず 400 応答（リクエスト吊り防止）、afterEach で `closeAllConnections` 後に close（keep-alive socket の stall 防止）、spawn 2 本＋broker＋HTTP に見合う 30s per-test timeout。10/10 連続 green＋full jest 84 suites/783 tests PASS で検証（両ブランチ push 済み）。(c) STOP-ALL が繰り返し ON になる挙動（過去の失敗 run の circuit-breaker 絡み？）は要確認。(d) `am start-foreground-service` は Knox で shell uid から不可＝実 RUN 発火は app UI タップ or scheduled のみ、adb は logcat/通知/`/sdcard` 観測に限定。**✅ b-1 needsWeb ガード 実機 PASS（2026-07-03, build 1697, 直接ハーネス 2/2）**: temp home（→STOP-ALL 非依存）＋mock server（→real LLM 不要）で installed executor を直接実行し、needsWeb＋URL 無し出力→`status=error`「no primary-source links」・draft 生成ゼロ（幻覚テンプレ非書込）、対照の needsWeb＋URL→`status=success`・draft 生成を確認。Tb1b の draft 完走で **LD_PRELOAD/budget fix が installed build で有効**なことも再確認。この「直接ハーネス（temp home＋mock server）」方式は device-state（STOP-ALL/local-LLM）を回避して §1 マトリクスを実機検証できる。**✅ C-2 source-registry 実機 PASS（2026-07-03, build 1697, 3/3）**: URL を含む draft 結果→`<home>/projects/shelly-content-studio/sources/source-registry.tsv` を自動生成し `ts\tagentId\ttoolLabel\turl` 4列で追記（Tc2a）、同一 agent 再 RUN で URL dedup＝二重追記なし（Tc2b）、registry に鍵/Bearer 漏洩ゼロ（Tc2c）を installed executor で立証（`register_source_urls` C-2 inc4 `cfd89d26` の実機確認）。**✅ C-2 Obsidian mirror 実機 PASS（2026-07-03, build 1697, 3/3）**: content-studio draft（`useGlobalOutput:false`, `outputDir=.../drafts/x`）＋`OBSIDIAN_VAULT_PATH`=temp vault で、primary（`drafts/x/<date>-xpost.md`）と keyword-routed mirror（`<vault>/50_Drafts/X/<同名>`）の両方が broker `fs.write` 経由で書かれ内容一致、mirror は vault 内に root-jailed＝`90_Log` へ誤ルートせず（Tc2m-a）、鍵/Bearer 漏洩ゼロ、vault 未設定は primary のみ・mirror silent skip（Tc2m-b、`resolveObsidianMirror` の `[ -n ] && [ -d ]` parity）を installed executor で立証（C-2 inc1 `8cc55414` の実機確認）。**→ C-2 は (a) multi-step orchestration ・(c) Obsidian mirror ・(d) scheduled/unattended fail-closed ＋ b-1 needsWeb guard ＋ inc4 source-registry が全て offline-green＋実機 PASS でクローズ。残る未クローズは (i) green-draft end-to-end（executor が実 local LLM で draft 完走＝端末 `LOCAL_LLM_URL` 8080 統一＋llama-server 起動待ち、executor 経路自体は §4 batch2 で完走証明済み）と (ii) b-2 `codex.exec`（要 user security sign-off・触れない）のみ。C-3（.sh 退役）は b-2 gate 待ちで正しく保留。**
- **Phase 1 — 反応＋永続＋脳（P1・〜10pd）**: L1 追加 `RECEIVE_BOOT_COMPLETED`＋`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`。`EVENT-001 event.queue`（durable/lease/retry） → `MEMORY-001`（FS-001＋sqlite FTS5 上の薄い層） → `MODEL-001` に eligibility-first＋routing-floor → action approval を署名付きに。
- **Phase 2 — マルチ窓口・安価ルート（P2・〜10pd）**: L1 追加 `NotificationListenerService`（Special Access＋Restricted-Settings 導線）。`NOTIFY-001`（read＋RemoteInput 返信）＋notify 入力の taint tagging ＋DM-pairing ＋Samsung deep-sleep 対策 ＋`SKILL-001`（agentskills.io 採用・quarantine 付き）。
- **Phase 3 — 音声＋起動＋公式窓口（P2・〜7pd）**: L1 追加 mic FGS（`RECORD_AUDIO` は宣言済）。`VOICE-001`（既存 STT/TTS＋Groq Whisper） → `INTENT-001 app.launch` ＋Telegram 公式 bot（HTTP-001 経由）/Discord(text)/Slack(Socket)/Email。
- **Phase 4 — computer-use・高危険・最後（P3・〜16pd）**: L1 追加 `AccessibilityService`（`SYSTEM_ALERT_WINDOW` は宣言済）。`UI-001 ui.observe/act`＋target allowlist＋**never-auto-approve**＋生体束縛ゲート＋ui 入力 taint（observe-only→suggest→承認付き act→限定自律）。＋MediaProjection（眼）＋`BROWSER-001`（compact refs）＋`CONTENT-001`＋`MCP-001`。
- **Phase 5 — egress 封じ込め・防御の本丸（P3・stretch・〜15pd+）**: L1 追加 `VpnService`。tun2socks 同梱でアプリ egress 許可制（per-skill は best-effort）。

**明示的に descope（構造的に不可 or 外部プラットフォーム都合）** → sync: README Status 表に「非対応」と明記:
- **WhatsApp 窓口** — ToS が 3rd-party AI チャットボットを禁止（2026-01-15〜）、非公式ライブラリは 2–8 週で BAN。公式 Business API は有料・cloud webhook（端末でホスト不可）。**Experimental/非対応。**
- **Signal 窓口** — bot API が設計上存在せず、signal-cli は重量 JVM、linked-device モデルが「端末自身が Signal 端末」と競合。**Deferred/非対応。**
- **iMessage 窓口** — Mac 常時稼働必須＋Apple の 2026-06 enforcement。Android 単体では**不可**。
- **RL / 大規模 trajectory 学習** — GPU/クラスタ必須（ハードの壁）。**trajectory ログ採取のみ**実施し端末外 export。RL/batch-gen は**非対応**。
- **共有スキルマーケット（他人の未検証 skill を安全実行）** — 単一 uid では /proc・ファイル・Keystore 共有のため隔離不可。**構造的に不可**。ユーザー自作・信頼前提、import は quarantine＋owner 承認で限定。
- **skill ごとの OS-level egress firewall** — app 子プロセスを個別遮断できない。VpnService でアプリ全体 allowlist までが上限（per-skill 帰属は best-effort）。

**達成できる窓口**: Telegram / Discord(text) / Slack(Socket) / Email（全部公式 API）。

---

### 🔴 Web-mandatory routing — 実機 end-to-end 検証待ち（quota 明けの必須ゲート）

**優先度**: P1（North Star コアの収集経路。実装済みだが実機 end-to-end 未検証）
**状態**: 実装 + 単体テスト + レビュー APPROVE 済み、push 済み（commit `203428c`、branch `claude/work-handoff-2qb1xd`、build 投入済み）。**両 web backend が一時的に quota 枯渇のため end-to-end 未確認。**

**背景**: 「ニュース収集→要約→保存」エージェントが、収集を Web 非対応の local LLM に振られて**空テンプレを幻覚**し success 偽装していた（出力 `agent-mqp6j9w1/output.md/2026-06-24-.md` がプレースホルダ）。真因は偽成功/昇格バグではなく**ルーティング**。修正＝`needsWeb`（収集動詞＋鮮度語）判定を新設し、非Web backend（local/Cerebras/Groq）を除外、`Gemini(grounded)→Codex`（一般）/ `Perplexity→Codex`（学術）/ `自律=Codexのみ` に振る。素の Gemini 呼び出しは不変、needsWeb 一般時のみ `tools:[{google_search:{}}]` 付与。

**実機で確認済み（2026-06-24, build 203428c 前）**:
- 端末ネット OK（`curl https://hacker-news.firebaseio.com/v0/topstories.json` が実 ID 取得）
- Codex は `sandbox: danger-full-access` / `approval: never` で起動＝**ネット+shell フルアクセス可**（quota あれば収集可能。net 保険として有効）
- Gemini キーは設定→`.env` 同期 OK（403"unregistered"→消滅、429 まで到達＝キーは届いている）

**quota ブロック中（明けたら必ず検証）**:
- **Codex**: usage limit、リセット **2026-06-24 23:51**。
- **Gemini**: `429 RESOURCE_EXHAUSTED` かつ **`limit: 0`**（＝`gemini-2.0-flash` の無料枠が 0）。別モデル（`gemini-2.5-flash` / `gemini-flash-latest`）に無料枠が残る可能性大。

**未検証（quota 明けに必ず実施、コマンド同梱で self-contained）**:
1. **Gemini grounding が実キーで効くか**（無料枠のあるモデルを特定）:
   ```bash
   . ~/.shelly/agents/.env
   curl -sS "https://generativelanguage.googleapis.com/v1beta/models?key=$GEMINI_API_KEY" | grep -o '"models/[a-zA-Z0-9.-]*"' | sort -u | head -40
   for M in gemini-2.5-flash gemini-flash-latest gemini-2.0-flash-001; do echo "== $M =="; curl -sS -m 30 -H "x-goog-api-key: $GEMINI_API_KEY" -H 'Content-Type: application/json' "https://generativelanguage.googleapis.com/v1beta/models/$M:generateContent" -d '{"contents":[{"role":"user","parts":[{"text":"今日の主要な国内ニュースの見出しを3つ、出典URL付きで。"}]}],"tools":[{"google_search":{}}],"generationConfig":{"temperature":0.2}}' | head -c 400; echo; done
   ```
   → 実在の見出し＋URL（`groundingMetadata`）が返るモデルを特定。`gemini-2.0-flash` が `limit:0` なら **Shelly のデフォルト Gemini モデル（`agent-executor.ts` `geminiApiCommand` の `gemini-2.0-flash`）をそのモデルに更新してプッシュ**（小変更）。
2. **Codex のネット可否**（usage 明け）:
   ```bash
   codex exec 'シェルで `curl -sS -m 15 https://hacker-news.firebaseio.com/v0/topstories.json | head -c 120` を実行し、数値IDの先頭3つだけ答えて。実行不可なら「NO_NET」とだけ。'
   ```
   → 実 ID なら net 保険成立。`NO_NET`/approval 停止なら Codex は収集に使えず「error → Gemini 登録/別モデル案内」に倒す。
3. **end-to-end**: ニュースエージェント（`agent-mqp6j9w1`）を RUN NOW → 出力が**実在ニュースの要約**（幻覚テンプレでない）になるか `~/.shelly/agents/agent-mqp6j9w1/output.md/` で確認。

**Follow-up（non-blocking）**:
- ~~orchestration ステップ内の昇格未配線~~ → ✅ **解消（commit 8fb8926, N3）**。`runLadderAttempts` を抽出し各ステップをラダーに通すので、収集ステップが Gemini(grounded)→Codex に昇格する。
- **N1 スケジュール .sh のクラウド解錠が前景のみ**: consent ありの自律 Web は前景(@agent/RUN NOW)では Gemini 優先に乗るが、**スケジュール発火が読む on-disk .sh は materialize 時の consent を焼き込む**ため、(a) 設定トグル後に全自律エージェントの再 materialize が要る、(b) スケジュール .sh 内の Gemini→Codex 連鎖が無い（429 で当該回 error→次スケジュール再試行）。前景は完全動作。スケジュール完全無人化の最後の一手として、トグル時の再 materialize ＋ in-script クラウド fallback を P1 follow-up に。
- ~~デフォルト Gemini モデルの更新~~ → ✅ **解消（commit 41ebb39）**。実機検証で `gemini-2.0-flash` 無料枠 = `limit:0`、`gemini-2.5-flash` = 無料枠あり + grounding 動作（groundingMetadata + 実在出典URL + webSearchQueries 取得）を確認。デフォルトを 2.5-flash に更新。これで web routing が無料枠ユーザーで end-to-end 成立。

**戻す条件**: 上記 1〜3 を build 203428c 以降で実機 PASS → ✅ + 確認 build 番号を付ける。

### G5 Phase 3 — inbound ゲートウェイの後回し項目

**優先度**: P2
**状態**: G5（Telegram inbound）を main にマージ済み（PR #89, build 1600）。セキュリティ核心（authz 完全一致 / サニタイズ / 特権昇格不可 / replay 安全 / DoS 境界）は純粋モジュール `lib/telegram-inbound.ts` の単体テスト 13 件 + セキュリティレビュー（Blocker/High なし）で立証。opt-in・既定 OFF。

**後回し**:
1. **ライブ Telegram の実機テスト（未実施）** — ユーザーが Telegram 非利用のため end-to-end round-trip（実 bot token での long-poll → 通知 → 確認カード → Confirm）は未検証。opt-in・既定 OFF で休眠のため実害なし。Telegram を使うか、別 inbound チャネルを追加する際に検証。
2. **inbound チャネルの選択肢（P2）** — ユーザーは Telegram 非利用。メール / 他メッセンジャ / Web フック等、実際に使うチャネルへの差し替え or 追加を将来検討（純粋コアの authz/サニタイズ設計は再利用可能）。
3. **Telegram webhook モード（P3）** — 現状は long-poll。webhook（既存 http stack 経由）にすればバッテリー効率が良いが、公開エンドポイントが要る。
4. **結果の reply-back（P3）** — 現状 outbound は通知のみ。inbound 元の Telegram チャットに結果を返す双方向化は未実装。
5. **inbound-origin マーカー / per-message rate-limit（P3）** — 確認カードに「Telegram 由来」表示、認可チャットからの flood への秒間制限。

**Why not now**: セキュリティ核心は Telegram 無しで立証済み、opt-in・既定 OFF で休眠。G6（orchestration・最重）の価値が勝る。

### G4 Phase 2b — Layer-2 ルーターの後回し項目

**優先度**: P1（クラウドキー欠如のフォールバックは UX 影響大）／ 他は P2
**状態**: G4（Layer-2 スコアリングルーター）をコア実機 PASS して main にマージ済み（PR #88, build 1597 系）。スコアラーが実機で稼働（Scores 行 + Why: Layer-2 scorer + confidence + 4候補）、on-device-first（ニュース要約 → transform → Local）を立証。ハードガード優先・オフライン決定論はレビュー + 単体テストで担保。

**後回し**:
1. **クラウドキー欠如のフォールバック（P1）** — auto-scorer がキー未設定の cloud バックエンド（Perplexity / Gemini）を選ぶと、実行時にエラーで止まり **local に degrade しない**（autonomous 経路は事前に api-key を拒否するが auto 経路には無い）。`resolveAgentRoute` で cloud 候補のキー可用性を見て、無ければ local に落とす preflight が望ましい。実機で genuine-research → Perplexity がキー無しで失敗するのを確認済み。
2. **Qwen-0.8B 分類の任意導入（P2）** — 現状はヒューリスティックのみ（/goal は許容）。決定論ヒューリスティックで足りるか実運用で測ってから。
3. **キーワード集合の重複（P2）** — scorer（CODE_KW 等）と `suggestTool`（CODE_KEYWORDS 等）が別々。drift しうるので将来統合。
4. **カタカナ code キーワード（P3）** — プルリク/レビュー 等が未対応で general に落ちる（安全側）。

**Why not now**: スコアリング・可視化・on-device-first・ハードガード優先という Phase 2b の核心は立証済み。クラウドキー fallback は G5/G6 後に着手（実害は cloud キー未設定ユーザーの genuine-research 時のみ）。

### G3 Phase 2a — スキルレジストリの後回し項目

**優先度**: P2
**状態**: G3（スキルレジストリ）をコア実機 PASS して main にマージ済み（PR #87, build 1594）。蒸留 save ゲート / SKILLS UI / Vault ミラー / **日本語 reuse マッチ（CJK バイグラム tokenizer）+ レシピ注入** / success-count / no-cloud-leak を立証。

**後回し**:
1. **one-shot `@agent` の skill 保存** — 現状 save 提案は scheduled の Run now のみ。one-shot（ephemeral 削除）経路では蒸留提案が出ない。最も一般的な会話フローなので、one-shot 成功時に gated 提案を足す価値あり。
2. **セマンティック / 埋め込みマッチ** — 現状は tag/keyword + CJK バイグラム overlap。ローカル埋め込みでの類似検索は未実装。
3. **スキルのアプリ内編集** — 現状は閲覧 / 削除のみ。trigger/prompt の編集 UI なし。
4. **tokenizer のカバレッジ境界** — 半角カナ（U+FF61–FF9F）・CJK 拡張B（補助面）は未対応。通常の JP 入力では問題ないが既知境界。

**Why not now**: 蒸留・再利用・注入という Phase 2a の核心は日本語含め立証済み。上記は網羅性の上積みで、G4（ルーター）の価値が勝る。

### G2 Phase 1 — 記憶層の後回し項目

**優先度**: P2
**状態**: G2（永続記憶）はコアを build 1591 で実機 PASS して main にマージ済み（PR #86）。memory-write（fact + result digest）/ recall 注入（生成スクリプトに焼かれることを実機確認）/ Memory UI / on-device 実行を立証。下記は first slice から意図的に外した。

**後回し**:
1. **スケジュール fire の自動 result 取り込み** — 現状 `captureRunMemory` は TS 経路（runAgentNow / Run now）のみ。native のスケジュール発火には TS post-run フックが無いため、定期実行は結果を自動記憶しない（recall 側はスクリプトに焼かれるので効く）。native 側 finish フックか、次回 materialize 時の結果ログ取り込みで対応。
2. **セマンティック / 埋め込み recall** — 現状は tag/keyword overlap + recency のオフライン score のみ。ローカル埋め込みでの類似検索は未実装。
3. **per-fire recall 鮮度** — recall は materialize 時にスクリプトへ焼かれる。スケジュール agent はインストール/起動修復時点の記憶で固定され、毎発火で再読込しない。頻繁に記憶が変わる用途では stale になりうる。
4. **name strip の漏れ** — 「覚えておいて」等の memory マーカーが PROJECT NAME に残る（表示のみ、動作影響なし）。`NAME_STRIP_RE` にマーカーを追加して整形。

**Why not now**: 記憶の書き込み・想起・UI・on-device 経路という Phase 1 の核心は立証済み。上記は品質/網羅性の上積みで、G3（スキル）の価値が勝る。

### G1 Phase 0 — 残りの実機検証（レートリミット明けの必須ゲート）

**優先度**: P1（**実リリース前の必須ゲート**。dev チャネルへのマージは済み、PR #85）
**状態**: G1 はコア部分を実機 PASS して main にマージ済み。下記の security-critical 経路が **未実機検証**。Codex usage limit（リセット 2026-06-24 23:51）で一部ブロック中。

**実機 PASS 済み（build 1589）**:
- audit 永続化（`~/.shelly/agents/audits/<id>-agent-driver-audit.jsonl` が実在・読める・one-shot 削除を生存。失敗 run でも `finish` 経由で保存）
- secret-guard 強制ローカル（tool=Codex CLI 設定でも Route: on-device / Local LLM に上書き、Cloud fallback disabled）
- reason log を詳細ポップアップに surface（Route / Guard / Secret / Why）
- draft one-tap 承認

**未検証（レートリミット明けに必ず実施）**:
1. **command-safety が危険 cli をブロック**（例 `rm -rf /`）し、**cli は決して one-tap 不可**（必ず in-app confirm）— security-critical
2. **webhook 承認**が宛先ホスト + payload preview を表示してから one-tap
3. **承認 single-use / expiry** — 使用済み承認の再タップが no-op（リプレイ不可）
4. **SNS vertical draft-only** — publish 能力に到達不可能なことを確認
5. **secret-guard の end-to-end**（ローカル LLM = Qwen をロードした状態で実要約が走るか。今回は llama-server 未起動で local-context digest にフォールバック。secret はローカルに留まったので security は正しいが、実行系として未確認）

**Follow-up（non-blocking）**: secret 種別ラベルの精度。`sk-ant-`（Anthropic）キーが `openai-like-key` と分類される。検出・強制ローカルは正しいが、汎用 `sk-` パターンより前に `anthropic-key` パターンを置く改善余地。

**Why not now**: usage limit で codex 依存の経路が 6/24 までテスト不可。secret-guard / reason-log / audit のコア（最大の新規攻撃面）は実機立証済みなので G2（記憶層）に進む価値が勝る。ただし上記 1〜4 は security 保証そのものなので、**実リリースに載せる前に必ず実機 green を取る**こと。

**戻す条件**: 上記 1〜5 を build 1589 以降で実機 PASS → このエントリに ✅ + 確認 build 番号を付ける。

**→ 検証手順**: PR #85 本文の device-test チェックリスト、および `docs/superpowers/specs/2026-06-20-secretary-completion-codex-sprint-handoff.md` G1。

### bug #150 — Gemini CLI interactive TUI promotion blocked

**優先度**: P2  
**状態**: v5.3.1 release blocker から除外。API route は維持。

**症状**:
- Gemini CLI 0.42.x が Android/musl PTY で blank startup / slow response / Shell tool signal 11 を出すことがある。
- patcher が minified production bundle に対して silent fail していたケースがある。
- `gemini --version` と account files の存在だけでは interactive CLI の release 品質を保証できない。

**戻す条件**:
1. Patcher を fail-loud 化し、miss した patch を `shelly-doctor` と logs に出す。
2. fresh install で `gemini` TUI 起動、1往復応答、Shell tool `find` / `ls` / `bash` 実行、失敗後の raw mode 復旧をすべて実機確認。
3. Worktrees / Quick Launch への復帰は README / AGENTS / CLAUDE / GEMINI / release notes 同期後。

**Why not now**: v5.3.1 の価値は Claude Code + Codex の real Android CLI 体験、API-backed AI Pane、更新済み Local LLM catalog にある。Gemini CLI を launch blocker にすると、既に動く主要体験のリリースを遅らせる割に品質保証ができない。

### git over HTTPS — autonomous agent runtime の latent gap（BASHRC_VERSION 230 で対話側は解決済）

**優先度**: P2
**状態**: 対話 PTY の `git()` は libexec_wrapper.so を preload して解決済（commit `fix(git): preload libexec_wrapper.so …`, BASHRC_VERSION 230）。**autonomous agent runtime 側は未対応**。

**症状/リスク**:
- 自律エージェント（または content-studio の command action）が `git fetch/push/clone` を **HTTPS** で実行すると、`git-remote-https` の child execve が app_data_file exec 拒否に当たり `cannot exec 'remote-https': Permission denied` で失敗しうる。
- agent runtime の `shelly_run_app_binary`（`lib/agent-executor.ts`）は raw linker64 経由で app-data binary を起動するが、`git()` shell helper を定義せず、libexec_wrapper の LD_PRELOAD を git に必ず付ける保証がない（`shelly-exec.c` の global LD_PRELOAD が scope に入るかは経路依存）。
- 現状 agent runtime が呼ぶ git は `git log` / `git status`（local-only、transport helper を exec しない）のみなので **実害は出ていない**＝latent。

**戻す条件**:
1. agent runtime（`shelly_run_app_binary` / `generateRunScript`）で git を呼ぶ経路にも、対話 `git()` と同じ `LD_PRELOAD=$libDir/libexec_wrapper.so` を git 限定で確実に付与する（global 付与は llama-server を壊すので不可）。
2. 自律エージェントから `git fetch --dry-run`（HTTPS）が transport helper 起動まで通ることを実機確認。

**Why not now**: 報告された症状（対話ターミナルの HTTPS git）は解決済。ユーザーの無人クラウド保存は DriveSync が担うため git push 自体が必須でない（出力先=Obsidian フォルダ書き込みで充足）。agent からの HTTPS git は将来 Codex-on-Shelly の自動 push 等で必要になった時点で対応。

### G6 パイプライン — charLimit のハード結線（v1 はソフトのみ）

**優先度**: P2
**状態**: v1 出荷済（`buildSteamPipeline` 4段＋`enforceCharLimit`/`clampCharLimit` 実装・テスト済）。文字数制限は**最終段の指示文（「N文字以内・超過厳禁」）にベイクしたソフト保証のみ**。

**ギャップ（agent-reviewed）**:
- `AgentOrchestrationConfig.charLimit` 型・`clampCharLimit`・`enforceCharLimit` は実装済だが**実経路では未配線**：`detectPipelinePreset` は `orchestration.charLimit` を落とし（`steps` のみ→`orchestrationSteps`）、`ConfirmedAgentDraft`/`createAgent` に charLimit フィールドが無い。よって型・ヘルパーは現状 dead code（ソフト指示だけが効く）。

**戻す条件**:
1. charLimit を draft→confirm card→createAgent まで通す（`ConfirmedAgentDraft.charLimit`、`createAgent` の orchestration 構築に反映）。
2. 最終段の保存前に `enforceCharLimit` を適用してハード保証（最終段 materialize に charLimit を渡し、`save_draft_result` 直前で result file を上限内に丸める）。

**Why not now**: 確認カードが登録をゲートし、ソフト指示でモデルは上限を守るので v1 は成立。ハード保証は X 投稿の厳密 280 字運用を始める時に必要。

**補足（既存特性・G6 で顕在化）**: orchestration の各ステップは `buildStepPrompt(base, step, priorResults)` の**全文**で `detectRouteSignals` される。base prompt は中立化済（`{topic}の定例レポート`）だが、**前段の収集結果（最新ニュース本文）が priorResults に載ると、要約ステップでも needsWeb が立ち web ルートになり得る**。dead-end ではない（cloud で要約は可能、consent ON）が「要約は端末内」の意図が崩れ cloud quota を食う。根治はステップを instruction でルートする `routeHint`（resolveEscalationLadder に渡す）だが orchestration 共通の変更で面積が大きいため後回し。P2。

### 自律エージェント制御面レビュー（2-model）— 残課題

2モデル＋人手のクロスレビューで挙がった自律エージェント制御面の穴。**#2（policy 配線漏れ）と one-shot cleanup（Med）は修正済**。残り：

**#1 action approval reply の偽造可能性（P1・security・要実機）**
- `wait_action_approval`（lib/agent-executor.ts）は reply の `runId` と `requestSha256`（＝リクエストの sha256、秘密でない）一致のみ検証。同一 UID（＝エージェントスクリプト自身）が reply ファイルを書けば自分の action（cli/webhook/notify）承認を偽造できる。
- 緩和事実：承認対象は**作成時にユーザーが設定したアクション**（cli コマンドは `agent.action.command` 固定、モデルが実行時に任意注入しない）。モデル選択コマンドの **driver escalation は公開鍵署名済**（AgentEscalationBridge / Android Keystore RSA + shelly-agent-driver の verifier）。よって任意 RCE でなく「ユーザー設定アクションの自動承認」＝defense-in-depth。
- 戻す条件：escalation 署名インフラを action approval に拡張（`AgentActionApprovalBridge` で reply を署名 → `wait_action_approval` が node 検証ヘルパーで公開鍵検証、pin は escalation と同様）。**crypto/keystore/承認フローの実機検証必須**。実機接続セッション（Codex-on-device / ワイヤレスデバッグ）で実装すること。

**#3 ab-article-eval が B2 driver を迂回（P2・consistency）**
- `ab-article-eval` は autonomous 許可（agent-credential-policy）だが `articleEvalCommand` が `codex exec` を直叩きし driver audit/pin/gate を通らない。ただし記事評価専用の制約ツールで**任意シェルを実行しない**ため gate の必要性は低い。整合性のため将来 driver 経由化 or 明示的に「driver 不要ツール」と仕様化。

**#2 の残り：workspaceRoot → driver --cwd（P2）**
- autonomyLevel は `--policy-json` で配線済。`agent.workspaceRoot` → `DRIVER_CWD` の配線は未（現状 `PROJECT_DIR`＝content-studio 既定）。workspace 分離を使う場合に必要。

**#2 境界の本丸：out-of-workspace write の無人 hard-deny（P1、次スプリント）**
- 現状 workspace 外への write は L2 で `gray`（escalate→承認待ち）。無人（承認者非在）では `wait_action_approval`（agent-executor.ts:635-658）が `ACTION_APPROVAL_TIMEOUT_SECONDS`(120s) で declined＝**実効 fail-closed**。だがこれは「無人＝承認者が来ない」＋「120s で declined」の **2つの実装事実の合流に依存した安全性**。誰かが利便性で gray のデフォルト承認 / タイムアウト延長 / auto-approve を足した瞬間、out-of-workspace write が**テストを赤にせず**開く。
- 対策: **無人検出時（承認者非在）に gray ではなく即 `deny` へ落とす分岐**を入れ（`lib/agent-policy.ts` の classify / 無人時の gray 処理）、「2条件の合流」を**1個の不変条件**に畳む。「無人なら 120s 待たず即 declined」だけでもタイムアウト依存が消える。深層防御の層を1枚増やす話で、今日の穴を塞ぐ話ではない（README ① 公開時点では収集経路＝書込面ゼロ＋Codex 経路は 120s fail-closed で穴なし）。境界バグスレッドの本丸近くなので別タスクではなくこのスレッドの一部として扱う。2026-06-27 の market/reliability レビューで提起。

**escalation 通知の poller 依存（要実機確認）**
- escalation 通知は `app/_layout.tsx` の RN/JS poller で drain。バックグラウンド実行で JS が生きていない場合に通知が遅延/欠落しないか実機確認が必要（action approval notifier は native 起動）。

**provider 表示の整合（likely fixed）**
- 「autonomous で Local 表示なのに Codex」系の混乱は `resolveAutonomousFinalTool`（commit c738a47/6a533b6）でカード表示＝保存ツール一致に修正済の見込み。実機で再確認。

### 曜日スケジュール NL パース — 残課題（agent-reviewed）

**優先度**: P3
**状態**: 複数曜日（`月曜と金曜` / 中黒区切り `火・金`）のパース＋確認カードの複数選択を実装・テスト済（`lib/agent-nl-parser.ts` `parseSchedule`、`components/panes/AgentConfirmCard.tsx`）。曜なしの並びは「**直後に時刻が続く**」ときだけ採用し、`火・水`（五行）`日・月`（日月）等の同形語誤検出を回避（クロスレビューで顕在化→修正済）。

**残る後回し（いずれも安全側の保守的 miss、誤発火なし）**:
1. **`火・金は毎週8時に…` 形が null になる** — 並びと時刻の間に `毎週` が割り込むと time-adjacency が崩れ、曜なし並びを拾えない。戻すには「別の場所に `毎週` 週次マーカーがあれば曜なし並びも信用する」緩和が要る。`火・金の8時に` / `火・金、8時に` / `火・金 8時に`（半角）等は動く。
2. **`土日`（区切りなしの連続）非対応** — 区切り必須にしているため連続2文字の週末語は拾わない。`土日`/`平日`/`週末` の語彙エイリアスとして別途追加可能。
3. **`火・金に8時に…`（助詞 `に`）が null** — lookahead の接続詞集合 `の|は|、|,` に `に` を含めていない（`に` は二重で不自然なため保守的に除外）。

**2モデル目（Codex）レビューで追加対応した分（実装済・テスト済）**: `1日1回/1日に1回/一日一回/1日1度`→daily（`7月1日に1回` 等の日付文脈は negated-class で除外）、頻度判明だが時刻なし→カードが `suggestedFrequency` で頻度を事前選択（`schedule:null` 維持・「時刻は仮」hint）、EN 時刻は `at N` 優先（`top 10 posts at 8`→8:00）、`derivePrompt` の `^.*?` 撤去で先頭話題を保持、`昼N時`→午後。

**さらに残る P3（今回は未対応）**:
4. **`正午`/`深夜`単体・全角数字（`８時`）・漢数字（`八時`）の時刻抽出**未対応。
5. **`平日`/`週末`/`土日`/`毎月1日`/`1日おき`** など語彙スケジュールは未対応（安全側で manual に落ちる）。

**2モデル目（Codex, 対象ブランチ確定後）レビューで追加修正した分（実装済・テスト済）**:
- `隔週`/`第N週`/`第N曜`/`週N回`/`biweekly`/`every other week` は whitelist 外なので「通常 weekly として確信登録」せず **manual に強制**（旧: `隔週月曜`→毎週月曜に化けていた）。
- `月曜日と火曜日`/`水・木曜日` の bare-run 抽出で `曜日` の `日` を日曜と誤検出していたのを修正（`曜日?` を strip してから抽出）。
- DOW/interval 入力検証を厳格化: `parseDowList` は `8`/`1,9` 等の範囲外を `null`、`cronToIntervalMs` は `*/0` を `null`、card `buildCron('custom')` は dow 0..6 範囲チェック。
- placeholder-time の Confirm gate を clock-time 頻度（daily/weekly/custom）に限定（`once`/`interval` に切替時のデッドロック回避）。

### Claude Code Bash tool Exit code 1

**優先度**: P1
**状態**: 未解決。v148〜v186 相当の Bash-tool / exec-wrapper / launcher 追従では解決せず、当て推量ビルドを停止。

**症状**:
- Claude Code の Bash tool が `Exit code 1` になり、Terminal からの `claude --version` や TUI 起動とは別経路で失敗する。
- Claude Code 2.1.143+ 以降、Bash tool harness / nested shell / env scrub / bionic `LD_PRELOAD` interposer の組み合わせが頻繁に変わり、`.bashrc_version` 148〜186 で約 40 回の改訂を重ねても安定した修正に至っていない。

**経緯**:
- 2026-05-21 の集中セッションで 7 ビルドと複数エージェント解析を投入したが、診断は次ビルドで毎回反証された。
- 主な仮説は `libexec_wrapper.so` null-deref、`env` relay / SELinux EACCES、`execve()` stack frame overflow など。いずれも単体の確定修正として main に載せるには不十分だった。
- リモートスクショ往復とデバイス内トレースだけでは、`--print` canary hang や `SHELLY_CLAUDE_PATCH_TRACE` 自体の起動阻害を切り分けきれなかった。

**次の一手**:
1. 当て推量ビルド禁止。まず観測手段を確立する。
2. シンボル付き `libexec_wrapper.so` と一致 build ID の tombstone、または APK 同梱 `strace` 相当の syscall trace を用意する。
3. native exec-wrapper / linker64 / env scrub の専用デバッグタスクとして再開し、1 仮説 1 証拠で進める。

**→ spec**: `docs/superpowers/specs/2026-06-10-bash-tool-exit1-observability-plan.md` で観測基盤を 3 層 (経路切り分け / syscall trace / symbol 化 tombstone) に具体化。

**→ 真因調査 (2026-06-12)**: `docs/superpowers/specs/2026-06-12-bash-tool-exit1-root-cause-investigation.md`。3 エージェント並列調査を一次ソースで突き合わせ、真因を **L6 (CC の shell snapshot 生成パイプライン) × L1 (Shelly の Bun.spawn polyfill 戻り値契約) の複合**に絞り込み。Knox(L5)/bionic(L4) は EACCES→exit126+avc ログという別シグネチャ・同ドメインで TUI の bash が exec 成功している事実から実質除外。「関数シェルが壊す」replay 説は `$libDir` ハードコード + `export -f` で反証。**回帰の証拠**: DEFERRED 履歴 build 693 (claude 2.1.140) では cli.js tier の Bash tool が exit 0 だった → 2.1.143+ の harness 変更による回帰。**最速プローブ**: `ANTHROPIC_LOG=debug claude --debug` のログに「Failed to create shell snapshot」が出るか1点で locus が二分 (APK 変更・root 不要)。CC 全般の snapshot/capture 脆弱性 (#12115 Fedora `/usr/bin/env bash ENOENT`, #41124 CachyOS, #42461 /tmp満杯, #52983 AlmaLinux) を Shelly 環境が踏み抜いている構図。着手は v6.0.0 告知後の専用ブランチ。

**Why not now**: Codex / Claude CLI の既存サポート面を壊さずに main を green に戻すことを優先する。未検証の exec-wrapper relay や launcher churn は main に載せない。

### Claude Code パッチ済み公式バイナリ オンデバイス PoC

**優先度**: P3 (実機 PoC で Track M が Q1 FAIL。古い claude 版の二分探索という細い道のみ残る)
**状態**: ✅ 実機 PoC 実施 (2026-06-12, Z Fold6)。**Track M (musl 公式バイナリ) は Q1 で FAIL** — `claude-code-linux-arm64-musl@2.1.174` が起動時 SIGSEGV (出力0)。ld-musl 単体と busybox(musl PIE) は同 ld で正常動作するので、segfault は Bun バイナリ自体の Android 起動不能 ([#50270](https://github.com/anthropics/claude-code/issues/50270) 再現)。packaging/SELinux 以前の問題で、現行 extracted Node 経路の正しさが裏付けられた。spec の「⚡ 実機 PoC 結果」節に全データ。残る前進方向は「古い claude (2.1.116 近辺、bug #117 成功版) を二分探索して Bun 破壊バージョンを特定」のみ＝運用コスト大につき P3 降格。

**目的**: 公式 Claude Code バイナリ (Bun SEA) を Shelly の bionic + Knox で動かせるか 1〜2 日級 PoC で白黒つける。現行 extracted Node 経路を置き換える/補完する候補の物理可否判定。

**調査で確定した前提** (3 エージェント並列調査 + 実物検証, 2026-06-10):
- ferrum/claude-code-android = **glibc バイナリ + `patchelf --set-interpreter` + `unset LD_PRELOAD` 直接 exec**。Samsung S26 Ultra/Knox で Bash tool 込み動作の実証あり (musl ではない)。
- 公式 docs 明言: **musl 版も `libgcc` + `libstdc++` + `ripgrep` が必要**、`USE_BUILTIN_RIPGREP=0`。「musl は libc 1 ファイル」説は誤り。ただし musl libs は再配置可能で合計 ~5MB (glibc 一式 ~50MB より軽い)。
- **前例**: bug #117 (2026-04-21 History) で **DNS patch 済み musl** 経由 (`resolvconf.c` patch、素の ld-musl は DNS で hang) で `./ld-musl ./claude --print "OK"` が Termux 実機成功済み (claude 2.1.116)。本 PoC の Track M / 検証B はこの再現 (resolvconf patch が前提)。ただし当時も Bash tool までは未確認、Shelly 本番 route には定着しなかった。
- AVF は Z Fold6 (Snapdragon) では二重に不可。proot は撤去済み (#139) で性能劣化報告あり。

**PoC が答える問い** (Exit Criteria):
- Q1 起動: パッチ済バイナリが `$libDir` から `--version` を返すか (Knox app_data_file exec 制約を独自 interpreter で踏み抜けるか)。**最大の関門**。
- Q2 Bash tool: `claude -p "run echo OK" --allowedTools Bash` が exit 0 か。
- Q3 認証: `claude setup-token` の `CLAUDE_CODE_OAUTH_TOKEN` で transplant なしに `-p` が通るか。
- Q4 TUI: 対話 `claude` が JNI PTY 上で描画・入力できるか (任意)。

**認証方針** (API 従量課金 NG 制約と整合): `claude setup-token` (1 年有効 OAuth) を第一候補。credential transplant (`~/.claude.json`, 9h 失効) は次点。**2026-06-15 開始の Agent SDK クレジット制度**で `-p` がサブスク内クレジット消費になる点に注意 (対話 TUI は従来枠)。

**→ spec**: `docs/superpowers/specs/2026-06-10-claude-patched-binary-poc-plan.md` (Track G=glibc / Track M=musl の 2 トラック、検証 A/B/C、意思決定マトリクス)
**→ 関連**: 調査本体 `2026-06-10-claude-code-on-device-investigation.md`、観測基盤 `2026-06-10-bash-tool-exit1-observability-plan.md` (Q1 が通れば exit 1 の経路切り分けも同時に前進)

**Why not now**: v6.0.0 は Codex 一本化が核のメッセージ。APK サイズ影響 (Track G で +50MB, Track M で +5MB) と CC 2.1.113+ の継続的破壊変更への追従コストがあり、ブラッシュアップフェーズには載せない。Q1 の物理可否が出るまで投資判断を保留。

## 🟢 現状サマリ (2026-05-08、BASHRC_VERSION 81、PR #34 + #37 着地)

**Phase 1 OAuth bridge 実機完了** (Galaxy Z Fold6 / Android 14):

| CLI | 実機状態 | ルート |
|---|---|---|
| **codex** | ✅ **完全 in-app login** (`codex-login --open` で auth.openai.com → ChatGPT サインイン → `~/.codex/auth.json` 自動生成) | shelly-codex-auth.js + file-queue + RN dispatch |
| **claude** | ✅ Browser Pane に OAuth URL 自動 navigate (`claude` REPL → `/login` → 選択 1) | xdg-open shim → file-queue → RN openUrl |
| **gemini** | 設計上同じ (実機未検証、credential transplant 済みアカウントの所有者なため) | 同上 |

**今日の主な発見** (重要、次セッションで覚えておくこと):

1. **`am start` from app uid is structurally blocked**:
   - Knox sepolicy で AMS が untrusted_app uid からの activity start を全部拒否
   - `cmd: Failure calling service activity: Failed transaction (2147483646)`
   - http:// scheme でも shelly:// scheme でも、`-W` でも `-f 0x10000000` でも同じ
   - **過去の `shelly-codex-auth.js` の `→ opened Shelly Browser Pane` は嘘だった** — `exec(am start...)` 失敗を callback で握りつぶしていた
   - 解決: file-queue + RN poller (RN main thread は activity context 内、AMS 経由しない)

2. **Shebang scripts in `app_data_file` are not exec-able**:
   - kernel binfmt_script が `file{read}` を caller domain に要求
   - Knox sepolicy で untrusted_app は app_data_file 読みを拒否
   - **解決**: native binary を jniLibs/ に同梱、$libDir 経由で symlink (libDir SELinux label は exec 許可)
   - v78 (`#!/system/bin/sh`)、v79 (`#!$HOME/bin/bash`)、v80 (`#!/system/bin/linker64 ...libbash.so`) 全て失敗、v81 で native binary に pivot して解決

3. **Android WebView の `wv` UA + `X-Requested-With` で OAuth が gate される**:
   - UA から `wv` 抜くと Anthropic / GitHub OAuth は通る
   - Google は `X-Requested-With` header (パッケージ名自動付与) でも検出 → UA spoofing だけでは不十分
   - 解決には Custom Tabs trampoline が必要 (Phase 1.2 deferred)

**今日の commit 列**: `c43ba7ba` (PR #33 Codex login UI) → `ac311fee` (CI hotfix #35) → `04d67482` (docs #36) → `1c367c47` (PR #34 squash, file-queue + xdg-open binary) → PR #37 (WebView responsiveness、build 25543799099 検証中)

**install 推奨**: PR #37 build 完了後の APK

---

## 🟢 現状サマリ (2026-04-29、build 769、BASHRC_VERSION 69)

**CLI 3/3 最新追従の実機確認完了** (Galaxy Z Fold6 / Android 16)。
`main` は `615dbed9` まで fast-forward 済み。

| CLI | 実機確認 | ルート |
|---|---|---|
| **claude** | ✅ `2.1.123` / `--print` / Bash tool PASS | updater-managed extracted Bun `cli.js` を Shelly 同梱 Node で実行。APK extracted / musl SEA / legacy cli.js は fallback |
| **codex** | ✅ `codex-cli 0.125.0-termux`; `codex -m gpt-5.5 "Say OK"` PASS | codex-termux native runtime。legacy tarball と新 `mmmbuto` npm-pack asset の両方に対応 |
| **gemini** | ✅ `0.40.0` | `package.json` `bin.gemini` 解決 + `GEMINI_CLI_NO_RELAUNCH=true` |

**今回完了した主な fix**:
- Claude Path D: Bun SEA から抽出した `cli.js` を Node で起動する経路を default 化し、オンデバイス updater でも同じ抽出/patch/smoke/promote を実行。
- Codex: `v0.125.0-termux` の `mmmbuto-codex-cli-termux-*.tgz` asset を npm `dist.integrity` で検証して取り込む。
- Gemini: hardcoded `bundle/gemini.js` ではなく package `bin` を実行時解決。
- runtime updater: `~/.shelly-runtime/.update.lock` で多重起動を抑止。3本同時 `shelly-update-clis --force` で1本だけ実更新、2本は `done (skipped, locked)` を実機確認。

**軽量化は未完**:
- `libclaude.so` は fallback としてまだAPKに残っているため、今回の修正単体ではAPK軽量化にはならない。
- 次に軽量化するなら、まず `libclaude.so` の削除またはlazy-fetch化が最も効果的。

---

## 🟢 現状サマリ (2026-04-20 evening、BASHRC_VERSION 43)

**CLI 3/3 実機動作確定** (Termux 午後セッション)。Shelly で claude / codex / gemini すべて対話モード起動 & 1 往復チャット成功:

| CLI | 状態 | 認証方式 |
|---|---|---|
| **claude** | ✅ 対話 REPL 動作 | 別環境で `/login` → `~/.claude.json` + `~/.claude/.credentials.json` を /sdcard 経由 transplant |
| **codex** | ✅ **TUI REPL 動作** | **Shelly 単独完結** (`shelly-codex-auth.js` device-auth、PKCE 自前実装、#114) |
| **gemini** | ✅ 対話 REPL 動作 | 別環境で `/auth` → `~/.gemini/` 全体 transplant |

**今日投入された主な fix** (commit 列: `b445073f` → `7000c578` → `e7328b2e` → BASHRC_VERSION 43 hardening pass):

Termux 午後セッション (Termux Claude Code):
- #114 codex TUI wiring (`codex.bin` 154MB bundle、BASHRC_VERSION 42)
- #102/#115 scope decision: claude/gemini transplant docs 整備
- #116 multi-pane keyboard input routing fix (e85694a3)
- #101 demote P0→P1 (実機で 401 消えた、観測継続)

Evening hardening pass (desktop、BASHRC_VERSION 43):
- #108 addPane silent failure → `useAddPane` hook で全 callsite 統一
- #112 Modal refocus → `<ShellyModal>` wrapper で構造的解決
- #106 表示破損 IME burst diag log (`commit BURST delta=Xms`)
- #100/#103 再検証 (git default identity の actually-writes、polling AppState gate の genuine pause)
- bashrc hardening: dead TMPDIR 削除、PS2='> ' 明示、DISABLE_AUTOUPDATER=1 (claude pin 防衛)
- CI codex.bin verify loud fail

**install 推奨**: 最新 build (BASHRC_VERSION 43)

**未解決 P0 (v0.1.0 RC ブロッカー)**:
- **#104** keyboard 回避失敗 — edge-to-edge + Android 15+ で ime insets が RN に届かない
- **#106** paste 表示破損 — バイトは正しいが画面が崩壊、burst diag で chunk-split 仮説確定待ち

**Scope decision (Shelly では fix しない、別パス):**
- **#101** codex rustls CA → P1 (実機 401 消、観測継続、恒久は codex-termux 再ビルド)
- **#102** claude OAuth → P2 (Chelly 責務、Shelly scope 外)
- **#115** gemini OAuth → P2 (同上)

**未解決 P0 (継続):**
- **#101** codex rustls CA — 暫定のみ、恒久は codex-termux 再ビルド (multi-day)
- **#104** keyboard 回避 — 診断ログのみ、実機値の logcat 未取得

**P1 (実装 / 検証残):**
- **#106 表示破損** (バイトは正しいが画面が崩壊) — IME chunk-split 仮説、diag log (`commit BURST delta=`) 入れた次回 install で確定。修正は coalescing 追加。
- BASHRC_VERSION 43 install 後に #100/#103/#108/#111/#112 全部実機検証必要

**未着手 / 別ブランチ:**
- shelly-cs Phase 1.5 SSH tunneling: `feat/ssh-tunneling` で Day 3 まで、Day 4/5 未完
- shelly-claude-auth.js / shelly-gemini-auth.js (codex-login pattern、in-app device flow) — ユーザー dismiss 済、当面 transplant で運用

---

## 🟢 現状サマリ (2026-04-15)

**v0.1.0 スモークテスト後の一括修正完了**:
- Wave A (#28, #54, #55, #57, #67): ChatBubble / Font picker / Voice release ✅
- Wave B (#27, #36, #58): IME paste P0 / PORTS JNI ✅
- Wave C (#60, #63): Command Blocks 配線復活 / vim restartInput ✅
- Wave D (#65): Immortal Sessions (Case C transcript replay) ✅
- Wave E (#51, #52, #53, #56, #61, #62, #64, #66): Preview pane / CRT / i18n / reflow / rehydration / Savepoint ✅

**一段落判定条件** (ユーザー合意):
1. Shelly 本体の致命的バグが 0
2. CLI (claude / gemini / codex) が AI ペイン or ターミナルで起動・対話できる

→ ビルド完了後に Phase 6 実機検証で上記 2 点を確認次第、v0.1.0 RC タグ。

---

## 🟡 一段落後チェックリスト (手が空いた時に検証)

これらは **スモークテスト未実施または薄い検証のみ** の項目。リリース候補判定後、時間があるときに順番に潰す。

### 必須 (リリース判断に直結する可能性)
- [ ] **CLI 起動** — `claude` / `gemini` / `codex` を AI ペインまたはターミナルで起動、1 往復対話。bug #63 修正で vim が動けば CLI も動くはず
- [ ] **AI Edit golden path** — ファイル書き戻しフロー (前回 Cerebras レート制限でスキップ)
- [ ] **Onboarding / SetupWizard** — 新規インストール時の初回体験
- [ ] **LLM ローカル 1 往復** — llama.cpp でモデル起動・推論 (bug #32 絡み)

### 品質確認 (出荷後の追加テスト)
- [ ] **GitHub 連携** — リポジトリ追加 / clone / status / diff / commit / push
- [ ] **Browser pane** — URL 入力 / ページ内検索 / 履歴 / share
- [ ] **Markdown pane** — rendering / スクロール / リンクタップ
- [ ] **Search 機能** — 右上 🔍 ボタン、検索スコープ
- [ ] **Repository sidebar** — Shelly / Nacre / LLM-Bench-V2 切替、cwd 連動
- [ ] **File tree** — サイドバーの FILE TREE (今回 "Add a repository above to browse" 表示だった)
- [ ] **Ports セクション** — 開放ポートをタップした時のアクション
- [ ] **Keyboard shortcuts** — Ctrl+C / Ctrl+V / Tab / ↑↓ / Paste / Alt など action bar のキー
- [ ] **設定画面** — 各設定項目の反映 (通知、haptic、AI provider 切替 etc.)
- [ ] **Notification / Toast** — エラーダイアログ以外の一般通知

### 既知の制約 (確認して仕様として許容 or v0.1.1 対応)
- [ ] **bug #34** (Known Limitations): `watch` コマンドが `/bin/date` を決め打ち → 代替ワークアラウンド記載済
- [ ] **bug #35** (Known Limitations): `busybox` 未同梱 → curl/nc/python3 -m http.server 代替記載済
- [ ] **bug #65 Case B 完全版**: 真の Immortal (対話状態まで保持) は Case C 応急実装中。v0.1.1 で SessionService 昇格予定 (Binder IPC 300 LoC)

---

## ルール

1. **README や Status 表にある機能を後回しにする場合は、必ず 🟡 / 🚫 の状態に降格させる**
2. **ここに書いていないものは存在しない** — 口頭・チャット内の「あとでね」は禁止
3. **P0 は次リリース前に必ず fix**、P1 は「出せるが推奨しない」水準、P2+ は気軽に積む
4. リリースノート / CHANGELOG 作成時は **このファイルの P0 が空か必ず確認**

---

## P0 — 次リリース前の必須対応 (v0.1.0 ブロッカー)

### ✅ claude-code v2.1.113+ の cli.js 消失問題 (対応済: BASHRC_VERSION 33 で 2.1.112 に pin)

**発見**: 2026-04-18/19 v32 実機テスト中、install.log に繰り返し
`[install] HEALTH CHECK FAILED` が記録されていることを発見。追跡した
結果、**`@anthropic-ai/claude-code@2.1.113` で `cli.js` が tarball から
削除された**ことが判明。

**経緯** (npm registry 調査):
- `2.1.112` — `bin.claude = "cli.js"`, tarball に `cli.js` (2.8 MB 純粋 JS) + `vendor/` 含む
- `2.1.113` — `bin.claude = "bin/claude.exe"`, `cli.js` 消失、代わりに `bin/` + `cli-wrapper.cjs` + `install.cjs`
- `2.1.114` — 同上

**cli-wrapper.cjs の中身** (2.1.113 以降):
```javascript
// 126 行。platform-detect して native binary を spawnSync するだけ。
// JS fallback は皆無。PLATFORMS マップに android-arm64 は無い。
function main() {
  const binaryPath = getBinaryPath();  // → Bun SEA 絶対パス
  spawnSync(binaryPath, process.argv.slice(2), ...);
}
```

**影響**: Shelly v32 の 3-tier fallback は `$HOME/.shelly-cli/node_modules/.../cli.js`
を探すが、Tier 1 (auto-updated) が `cli.js` を持たない → 毎回 Tier 3
(bundled golden = 2.1.105) に fall through する仕様に。

**対応 (BASHRC_VERSION 33)**:
- `.github/workflows/build-android.yml` の `Bundle AI CLIs` step で
  `@anthropic-ai/claude-code@2.1.112` を明示 pin
- `HomeInitializer.kt` の `__shelly_bg_cli_update` で同 pin
- `--libc=musl` と `@anthropic-ai/claude-code-linux-arm64-musl` の強制 install を削除

**2026-04-29 Path D promoted**: `feature/claude-bun-extract-node`
で `@anthropic-ai/claude-code-linux-arm64-musl@latest` の Bun SEA
`.bun` section から `cli.js` を `objcopy` + Python で抽出し、
Shelly の bionic `node` で走らせるルートを追加。Galaxy Z Fold6
実機で `--version` / `--print` / Bash tool / interactive paste が通った
ため、BASHRC_VERSION 67 でデフォルト優先へ昇格。musl SEA は
`SHELLY_DISABLE_EXTRACTED_CLAUDE=1` 時のfallbackとして残す。
最新版 bundle の `using` / `await using` 構文は Shelly の Node で
parse できないため、CI で `const` へ最小変換して `node cli.js
--version` まで検証する。
musl SEA 直実行の `__errno_location` / Bash tool 障壁を回避できる
可能性があるが、Anthropic の bundle layout drift に弱いため CI で
fail-loud する。詳細:
`docs/superpowers/specs/2026-04-29-claude-bun-extract-node-handoff.md`。
- 併せて `cp -al` の staging ディレクトリネスト bug を修正

**戦略的影響**:
- **ローカル claude-code は 2.1.112 で frozen**。2.1.113+ の新機能
  (`/rewind`, `/bashes`, Skills hot reload, Sonnet 4.5 デフォルト化) は
  ローカルでは使えない
- **"常に最新 claude-code" は Codespaces 経由が唯一の道** に → shelly-cs
  Phase 1 実装の戦略的裏付け (BASHRC_VERSION 34)

**優先度**: 元 P0、解決済み。コミット: `b7061d57`, `15ee5843`。

---

### ✅ Ask Pane Stage 1 — Shelly self-documenting assistant (実装済: commit 6de28e13)

**動機**: Shelly の機能が多すぎて覚えてられない。AI に聞いたときに「その機能はない」と言われたら、そのまま issue に投げられたら超便利。

**Stage 1 で shipped 範囲**:
- 新 pane type `'ask'` 追加 (hooks/use-multi-pane.ts, pane-registry.ts)
- `components/panes/AskPane.tsx` — 質問入力 + Groq streaming 回答 + ステータスバッジ (✅/⏳/❌)
- `lib/ask-context.ts` — PRIMER + FEATURE_CATALOG dump + curated shipping/roadmap snippets
- 既存 `groqChatStream` を `systemPromptOverride` 経由で流用 — 新規 LLM plumbing ゼロ
- AddPaneSheet / LayoutAddSheet / PaneSlot の選択肢に統合

### ✅ Scouter Widget Stage 1+2 — データ正確化 + 見た目オーバーホール (実装済・実機検証 PASS、2026-06-10)

**完了**: Stage 1 (`2f06d63b` live rate-limit override / 60s heartbeat / render-time footer / LiteLLM cost) + Stage 2 (状態色 / LOCAL offline 修正 / 会話2行 YOU+CODEX / [OK]重複解消 / Chronometer / 文字サイズ / `MODEL`→`LOCAL`) + 通知カテゴリ別チャンネル (`306015d2` approvals/choices/errors=HIGH heads-up) + 通知本文フル表示 + 5セル四角ゲージ (緑→critical 全赤, `448eb38a`) + updater ハング修正 (`89a9eb09`) + 相対時刻 idle 行 (`c4bc630e`) + README 反映 (`b42f92cf`)。判断A (ProgressBar 不採用→Spannable) 採用。実機 scrcpy で検証 PASS。

### Scouter Widget — 残ポリッシュ (任意・次セッション以降)

**優先度**: P2 (任意の小ネタ)

- **git ブランチ表示** — `snapshot.gitBranch` を widget に (hook が出していれば)。`CODEX@PROJ` 近傍。
- **エラー詳細** — status=ERROR 時に STATE 行へ `lastError` を短く (今は "Error in HOME" のみ)。
- **ctx% ゲージ (3本目)** — Codex が `contextPercentRemaining` をほぼ出さないので出る時だけ。価値低。

### Secretary MVP — ウィジェット導線 (Scouter widget 拡張: trigger + status)

**優先度**: P1 (着手条件クリア。実装はモバイル連携セッションで)
**状態**: 🟢 着手可。**ブロッカー（コアループ未完）は解消** — コアループ (NL→確認カード→ゲート→action→無人 AlarmManager 発火) は **v7.0.0 で on-device 立証・出荷済み** (N=1 デモ)。ユーザー決定 (2026-06-27): **A（入力ショートカット）と B（登録済みエージェントを1タップ RUN＝カード無しの本物）を両方実装**。実装はモバイル連携セッションで後ほど。
**→ 実装引き継ぎ (cold-start resume)**: `docs/superpowers/specs/2026-06-27-widget-agent-launch-handoff.md`（HEAD の file:line・A/B 設計・ガード・実機検証手順を内蔵）。**B の肝**: widget ボタン → `PendingIntent.getForegroundService` で `TerminalSessionService.ACTION_RUN_AGENT`（v7.0.0 のアラーム発火と同一 intent）を叩く＝アプリを開かずカード無しで既存エージェントを発火。

**何を足すか** (既存 `ScouterWidgetProvider.kt` の拡張であって新規 widget ではない — インフラは 2026-06-10 に実機 PASS 済み):
- **トリガー導線** — ウィジェットから「〇〇やって」を最短距離で開始。`ScouterWidgetPromptActivity` に deep-link action (例 `shelly://agent/new?voice=1`) を1本追加し、tap → チャットを音声待機状態で開く。配線 (`promptPendingIntent` / `ScouterWidgetPromptActivity` / `$HOME/.shelly-deep-link-queue` poll) は全て既存・実証済み。**ほぼタダ。**
- **ステータス行** — 次回スケジュール実行 (agent name + 次 fire 時刻) と直近結果 (success/error) を `ScouterStateStore` snapshot に2フィールド追加してレンダ。上の「Scouter Widget 残ポリッシュ (gitBranch/lastError を widget へ)」と同じ snapshot 拡張パターン。**安い。**

**やらないこと / ガード**:
- **スケジュール自律実行の承認をウィジェットに置かない。** 既存の widget 承認ピル (ALLOW/DENY) は*ライブ Codex PTY* に `y\r` を書く方式で、スケジュール実行には PTY が無い。スケジュール承認は MVP §2.6 の「run-id 束縛・単回・期限付き」を満たす net-new ハンドラ (B5) が必要で、これは**通知側に置く**。ウィジェットの既存ライブ PTY 承認は残すが、スケジュール承認導線は足さない (replay/stale を招くため)。
- 承認をどうしてもウィジェットに出す場合は B5 の stored-action dispatch ハンドラに相乗りし、single-use/expiry を必ず共有すること。別実装で速攻ボタンを作らない。

**Why not now**: MVP の "one outcome" は NL→カード→ゲート→action のコアループ。ウィジェット導線は追加導線であって核ではなく、コアループ未完で先に作っても見せ場が無い。ただしインフラが既存なので、コアループ着地後の着手コストは小さい (trigger=deep-link 1本 / status=snapshot 2フィールド)。

→ sync: 着手時に MVP spec の §7 Parked から本項へ移動し、README Secretary 節に widget 導線を追記。

### 一過性レイアウト崩れ — Updates モーダル開閉

**優先度**: P2 / 再現条件未確定

**症状**: Updates モーダルを開閉した後、Agent Chat ペイン等のレイアウトが一時的に崩れる。**キーボード表示/非表示で回復**。再現が安定しない (RN の初期レイアウト測定 race 疑い、ハングしたモーダル dismiss との関連も)。updater ハング修正 (`89a9eb09`) でモーダルが「決着状態」で閉じるようになり改善する可能性。再現条件が固まったら `ShellLayout`/`MultiPaneContainer`/`PaneSlot`/AgentChatPane の `flex`/`onLayout`/insets を調査。

### updater `fetchWithTimeout` end-to-end ハードニング

**優先度**: P2

**Why**: `89a9eb09` で `refresh()` の3 fetch を `withTimeout(25s)` で囲って永久ハングは根治したが、`fetchWithTimeout` 自体は依然ヘッダ段階までしか abort timer を保持しない (本文読み取りは圏外)。他の呼び出し元が `.json()`/`.text()` する場合は同じハングが再発しうる。`fetchWithTimeout` を本文消費まで abort 有効にする (or 各呼び出しを `withTimeout` で囲む規約化)。

### Agent Chat ペイン — 既知の不具合 (実機観察 2026-06-10, USB scrcpy)

**前提**: セッション検出/バインド自体は動作 (起動直後は一時的に "No Codex session observed" になるがすぐ `Bound` する)。以下は v6.0.0 実機で観察した別個の不具合。

- **✅ #3 セッションタブが per-workspace で1つに集約 (修正済・実機検証待ち)** — `sessionTabWorkspaceKey` を「ライブbound (`bindingConfidence==='reliable' && ptySessionId`) なセッションは `live:${codexSessionId}` で独立タブ、stale/unbound は従来通り `${cwd}:${model}` で集約」に変更 (方針A改良版, ユーザー選択)。これで別ターミナルの Codex が同じ dir/model でも並ぶ＋履歴セッションは乱立しない。レビュー GO。次ビルドで実機 (ミラー) 検証。
- **#2 返信プロンプトの一瞬重複 (P2)** — `localReplyEvents` (楽観表示) + JSONL/store イベントが dedup 一致まで一瞬二重描画。軽微フリッカ。dedup キー (timestamp/text) の窓を詰める。
- **#1 キーボードが隠せない (P2, 一過性)** — composer/terminal の focus 保持 or softInputMode 起因。**バックグラウンド化で回復**。Updates モーダル開閉のレイアウト崩れと同類の RN/Samsung 一過性 glitch。再現条件未確定。`ShellLayout`/IME 経路調査。

**Why not now**: release (v6.0.0) 直後に Agent Chat (widget とは別領域) を当て推量で同時修正するのはリスク。USB ミラーで検証ループを回せる状態なので、Agent Chat に絞った focused セッションで潰す。#3 は design 判断 (ユーザー意図) が先。

---

### ✅ (旧) Scouter Widget Stage 2 — 見た目オーバーホール (設計完了 → 上記で実装完了)

**優先度**: ~~P1~~ → 完了 (上記 ✅ エントリ参照)

**設計書**: `docs/superpowers/specs/2026-06-09-scouter-widget-stage2-visual-overhaul.md`

**Why not now**: 視覚リスク高 + 既存 approval/choice/ASK/LOCAL/footer/resume フローへの回帰リスク。Stage 1 (live rate-limit override + 60s heartbeat + render-time footer + LiteLLM cost) の実機検証が先。テーマ (緑モノクロ HUD) は維持。

**内容 (additive 中心)**:
- 項目6 Chronometer (RemoteViews `setChronometerCountDown` API24+): rate-limit reset カウントダウン + session 経過時間。可視時は再描画なしで自走 → idle 凍結緩和 + 動く感。
- 項目7 ゲージ (5H/WK 残量 + ctx): **Spannable ASCII バー**で閾値色 (>25%緑 / ≤25%amber / ≤10%red)。API24–30 で ProgressBar 動的 tint 不可のため本物 ProgressBar は不採用 (判断A)。
- 項目8 状態色分け (idle緑/thinking明緑/waiting amber/error・rate-limit red) + used/left 明示 (混同防止) + dim 階層 + Local offline 1行圧縮 + [OK] 重複解消 + 下段ヘッダ `MODEL`→`LOCAL` (語衝突)。Spannable+ForegroundColorSpan で1行内個別色分け。

**触るファイル**: `res/layout/scouter_widget_medium.xml`, `ScouterWidgetProvider.kt` (色定数 + `colorForStatus` 拡張 + Chronometer バインド + `gaugeSpan`), 必要なら `CodexScreenInspect.kt` (reset 時刻 parse)。

→ sync: 実装着手時に本エントリへ ✅ + commit SHA。

---

**Stage 2 予定** (設計完了、実装未着手 — docs/ask-pane-stage2-design.md 参照):
- `[📝 Create GitHub issue]` ActionBlock (NOT_AVAILABLE 時に表示)
- Issue 作成 flow: 質問 + AI 回答 + 環境情報を template に pre-populate、editable modal で preview → POST /repos/RYOITABASHI/Shelly/issues
- Token は `~/.shelly-cs/token` (0600、`shelly-cs auth` で保存済) を expo-file-system で読み込み
- `labels: ['from-ask-pane']` 一律付与

**Stage 3+ (将来)**:
- dedup search (既存 open issue との類似性チェック)
- category label 自動付与 (feature-catalog.category ベース)
- "What's new" card (CHANGELOG [Unreleased] の自動引用)
- pane-local history (AsyncStorage)
- voice input (PaneInputBar 統合)
- README/CLAUDE.md/DEFERRED.md 全文 ingestion via CI-generated docs-content.ts

**優先度**: Stage 1 済み、Stage 2 は P1 (1-1.5 日工数)。

---

### ✅ Codespaces 統合 Phase 1 minimum (実装済: BASHRC_VERSION 34, commit 15ee5843)

**動機**: claude-code 2.1.113+ が Android bionic で動かなくなったため、
**"本物の最新 claude-code" をモバイルで使う唯一の道は Codespaces 経由
のリモート実行** になった。

**Phase 1 minimum で landed した物**:
1. `shelly-cs` CLI (Pure Node, ~450 LoC, `assets/shelly-cs.js`)
2. OAuth device flow (GitHub OAuth App `Ov23liLDXUTGYlzzhlLG`)
3. `list`, `create`, `open`, `stop`, `delete`, `doctor`, `logout`
4. env-var overridable constants (`SHELLY_OAUTH_CLIENT_ID`,
   `SHELLY_CS_DEFAULT_REPO`, `SHELLY_CS_SCOPE`)
5. Template repo `RYOITABASHI/shelly-codespace-template` (Node 20 +
   claude-code postCreateCommand)

**Phase 1.5 送り (次スプリント)**:
- **SSH tunneling**: GitHub Codespaces の native SSH は gh CLI の
  proprietary tunnel infrastructure (WebSocket + JSON-RPC) 経由。
  実装候補 3 通り (下記 "Phase 1.5 設計メモ" 参照)
- **SecureStore bridge**: 現在 token は file (`$HOME/.shelly-cs/token`,
  0600)。JSI 経由で expo-secure-store に橋渡し
- **Browser Pane auto-open**: 現在 `am start -a VIEW` で OS 標準ブラウザ
  起動。JSI hook で Shelly 内蔵 Browser Pane に切替
- **Clipboard monitor**: device code copy → URL 自動オープンまで自動化
- **Auth polling**: device flow 完了を auto-detect、Shelly 通知で完了表示

**Phase 2 以降 (Sidebar 統合)**:
- `Sidebar → CODESPACES` セクション (Worktrees pattern 踏襲)
- タップで SSH 接続 → Terminal Pane に claude-code
- 30 秒ポーリング or WebSocket で status 更新
- 長押しメニュー (start / stop / rebuild / delete)

**Phase 3 (透過化)**:
- `claude()` 関数に Tier 0 (Codespace tunnel) 追加
- `~/.shelly-cs/config.json` に default codespace 設定
- `claude "hello"` 打つだけで裏で SSH tunnel 経由で remote claude-code 実行
- ユーザー体験: "Android で `claude` 打てば動く" が完全復活 (ただし裏は
  Codespace)

**優先度**: Phase 1 min P0 (解決済み), Phase 1.5 P1 (次スプリント), 2/3 は P2。

---

### bug #104 — ソフトキーボード回避失敗 (edge-to-edge + Android 15+)

**発見**: 2026-04-20 最新ビルド `d613f78c` 実機検証 (Z Fold6 / Android 16)
**症状**: ソフトキーボードを起動するとターミナルペインの action bar (Ctrl+C/Tab/↑↓/Paste/Alt) と入力プロンプト行が完全にキーボードの下に隠れる。`KeyboardAvoidingView` が機能しておらず、ペインが 2160px 高さのまま描画されてキーボードが上に重なっている。
**logcat で確認した事実**:
- adb dumpsys window InputMethod で IME frame `[0,1303][1856,2160]` = キーボード高 857px を計測できている
- つまりシステム側は ime insets を通知しているが、RN 側がそれを使っていない
**原因仮説**:
- `android/gradle.properties` で `edgeToEdgeEnabled=true` (Android 15+ デフォルト)。edge-to-edge 有効時はシステムが自動で ime insets を適用しないため、アプリ側で `WindowInsets.Type.ime()` を明示的に padding に加える実装が必要
- 直近コミット `32cdad50 fix: keyboard avoidance for all panes` が入っているが効いていない → 特定ペイン / 特定 IME (Samsung Keyboard) で効かない可能性
**影響**: **ターミナル入力が物理的に不可能**。v0.1.0 最大のブロッカー。
**次アクション**: `react-native-safe-area-context` の `useSafeAreaInsets()` に加えて、`useAnimatedKeyboard()` (react-native-reanimated 3) or 手動 `Keyboard.addListener('keyboardDidShow', ...)` で `ime` inset を取得して padding に加える。`KeyboardAvoidingView` を自前実装に置き換える必要がありそう。
**優先度**: **P0 最優先**

---

### ✅ bug #114 — codex TUI wiring (解決済: commit acd13d5e + BASHRC_VERSION 42)

**発見**: 2026-04-20 TUI エージェント調査。`codex help` の Commands が `resume/review/help` の 3 つだけで、対話モードに入れなかった。
**判明した真因**: codex-termux tarball には実は 2 つのバイナリが同梱されている:
- `codex-exec.bin` (106 MB) — 1-shot 実行専用 (`exec/resume/review/help` サブコマンド処理)
- `codex.bin` (154 MB) — **完全な ratatui TUI REPL** (引数なし or bare prompt 起動)

Shelly の CI ワークフローは従来 `codex-exec.bin` だけを `libcodex_exec.so` として jniLibs に配置していて、**TUI バイナリを完全に捨てていた**。`codex.js` の shelly-patcher も `codex_exec` に固定 spawn していたため、`codex` コマンドは常に 1-shot モードしか動かなかった。
**実装内容** (commit `acd13d5e`):
- `.github/workflows/build-android.yml`: `codex.bin` を `libcodex_tui.so` として追加 copy (+154 MB APK)
- `LibExtractor.kt`: `libcodex_tui.so → termux-libs/codex_tui` 展開エントリ追加
- `HomeInitializer.kt`:
  - `codex()` bash 関数を全書き直し: `exec/resume/review/help` サブコマンド → `codex_exec`、それ以外 (bare invocation, options, 自由記述 prompt) → `codex_tui`
  - 不在時に silent fallback ではなく明示的エラー + exit 127
  - `_run` が既に `linker64` を呼ぶので二重呼び回避 (レビューで blocking 検出)
  - whitelist から `mcp/completion/login/logout` 除外 (fork 未サポート、codex-login は別ルート)
  - BASHRC_VERSION 41 → 42 (.bashrc 強制再生成)
**実機検証 (2026-04-20 14:31 JST)**: 新 APK (`24644652433`) install 後に `codex` (引数なし) 起動 → **ratatui REPL 表示**。model `gpt-5.4`、/statusline、/model、Tip hint、placeholder `Improve documentation in @filename` すべて出現。認証は既に shelly-codex-auth.js 経由で済んでいたため /login 不要。
**副次効果**: APK サイズ約 441 MB → 596 MB (+155 MB)。GitHub Releases 配布前提なので許容範囲。
**優先度**: ✅ 解決済 → v0.1.0 RC 含む

---

### 🟡 bug #101 — codex TLS: rustls-native-certs 問題 (実機で解消を観測、真因不明)

**発見**: 2026-04-20 朝、`codex "hello"` logcat transcript 再描画で確認
**症状 (朝 01:16 時点)**: codex-termux バイナリが OpenAI API 接続時に
```
ERROR codex_api::endpoint::responses_websocket: failed to connect to websocket:
IO error: no native root CA certificates found (errors: []), url: wss://api.openai.com/v1/responses
ERROR: unexpected status 401 Unauthorized: Missing bearer or basic authentication in header
```
**当時の仮説**: Shelly は `$SSL_CERT_FILE` / `$CURL_CA_BUNDLE` / `$NODE_EXTRA_CA_CERTS` / `$REQUESTS_CA_BUNDLE` を `.bashrc` で export しているが、**Rust の `rustls-native-certs` は OS のネイティブ証明書ストアを直接読む設計** で env var を見ない。Android にはそのネイティブストアが無いので no native root CA certificates。

**更新 (2026-04-20 14:31 JST 実機検証)**: 新 APK (bug #114 fix 入り, BASHRC_VERSION 42) で `codex` TUI 起動後、`codex "hello"` も 401 を出さずに `Hello. How can I help?` を返した。BASHRC 再生成で CA bundle 参照が効いた可能性、もしくは朝の 401 は別要因 (auth.json が壊れていた、refresh token 一時失効など) の可能性。

**次アクション**:
- 継続観測: `codex "何か長めの質問"` を時間空けて叩き続け、再現するか
- 再現した場合のみ: codex-termux upstream に `rustls-tls-webpki-roots` feature 有効化 request
- 現状: ユーザー可視の不具合なしとして優先度を下げる

**優先度**: P0 → **P1** (実機では動作中、観測継続が必要)

---

### 🟡 bug #102 — claude OAuth 400 (回避策確立、恒久修正は未実装)

**現状 (2026-04-20 10:04 JST 実機検証)**: credentials transplant で完全動作確認。Shelly 内での /login フローは依然 400 のまま (恒久修正は v0.1.1 以降)。

**真の原因** (夜間 dev handoff §4-1 + 10:04 実証で確定):
- claude は Shelly に `xdg-open` / `termux-open` / `open` のいずれも無いため **manual paste mode** にフォールバック
- 対策として `$HOME/bin/xdg-open` に `am start -a VIEW -d $1` ラッパーを置いたが claude は依然 manual paste mode → xdg-open の有無以外の signal を見ている可能性 (要追加調査)
- manual paste mode での PKCE verifier 保存先が謎、コード貼り付け後に 400
- MEMORY.md に書いてあった `/tmp/claude` sed や CLAUDE_CODE_TMPDIR 系は **2.1.112 cli.js で既に dead code** → 対処しても無意味

**✅ 実証済の回避策 (credentials transplant)**:

事前条件: 別環境 (Termux 等) で claude 認証を完了させた `.credentials.json` + `.claude.json` を持っている。

```bash
# Termux 側 (Claude Code が動く環境)
cp ~/.claude.json /sdcard/Download/shelly-claude-root.json          # 32KB
tar czf /sdcard/Download/termux-claude-dir.tar.gz -C ~/.claude .     # 948MB (history.jsonl 込み、小さくしたければ excludes で絞る)
gunzip -k /sdcard/Download/termux-claude-dir.tar.gz                  # 1.8GB 展開形 (Shelly の tar が /bin/zcat ハードコードなので uncompressed 必要)

# Shelly 側
cp /sdcard/Download/shelly-claude-root.json ~/.claude.json
chmod 600 ~/.claude.json
cd ~/.claude && tar xf /sdcard/Download/termux-claude-dir.tar        # ~/.claude/ 全体を上書き
claude                                                                # → onboarding スキップ、"Welcome back XXX" が出れば勝ち
```

**決定的な発見**:
- **`~/.claude.json` ($HOME 直下、32KB)** が onboarding 完了 + 認証本体の正本
- **`~/.claude/.credentials.json` (OAuth トークン) だけでは不十分** ← 09:38 に credentials.json だけ置いて失敗した原因
- `~/.claude/` 全体の transplant は補助 (settings.json / projects/ でセッション継続に便利)

**制約**:
- `expires_at` 約 9 時間 (Termux 側の access_token の残り期限) → 期限切れ後は Termux で再 /login して transplant やり直し
- refresh token が Cloudflare WAF で弾かれる可能性 ([#47754](https://github.com/anthropics/claude-code/issues/47754)) → 確認 TODO
- **⚠️ Termux 側 claude-code は `@2.1.112` で pin 必須**。2.1.113+ は cli.js が Bun SEA バイナリに置き換わり、`node cli.js` 経路が死ぬ ([#50270](https://github.com/anthropics/claude-code/issues/50270))。**2026-04-21 に実際に Termux 側が 2.1.116 に auto-update されて claude 起動不可になる事故が発生**。毎回 `claude` 起動時に自動更新が走る仕様なので、以下いずれかの対処必須:
  - **A. 起動前に pin 戻し**: `npm i -g @anthropic-ai/claude-code@2.1.112`
  - **B. 書込み禁止でロック** (推奨): `npm i -g @anthropic-ai/claude-code@2.1.112 && chmod a-w /data/data/com.termux/files/usr/lib/node_modules/@anthropic-ai/claude-code`。以後 auto-update が permission denied で無害化
  - **C. `DISABLE_AUTOUPDATER=1` export** (未確認、v2.1.112 で効くかは Anthropic upstream コード次第)

**🎯 スコープ判断 (2026-04-20)**: Shelly は **ゼロ状態ユーザー向けではなく、既に開発環境を持つユーザー向け** のツールとして再定義。初心者向けの「ブラウザから直接 /login 完結」体験は **Chelly (Chat UI を別リポで OSS 化する姉妹プロジェクト)** の責務。Shelly 本体での /login 完結実装は **スコープ外**。

→ **優先度**: P2 (Shelly の設計思想と合わない。v0.1.0 では README に transplant 手順を明記して「上級者向けの手作業セットアップ」として出荷)

**恒久修正候補** (もし Chelly 連携が遅れた場合の Shelly 側 fallback、v0.2.0 以降):
1. **Shelly 内 credentials import UI** — Sidebar に「Import from external claude install」ボタン追加、/sdcard/Download/ からピック (最小工数)
2. **shelly-claude-auth.js 自作** (dev handoff §4-1 回避策 3, ~250 LoC) — codex-login と対称のデバイスフロー実装、PKCE + am start で完結させる
3. **xdg-open 以外の signal を特定して潰す** — claude 2.1.112 cli.js を再解析、`isTTY` / `terminal.type` 等の detector を探す

**→ sync**:
- README.md に credentials transplant 手順を明記 (done TODO → 本コミットで対応)
- MEMORY.md / `2026-04-20-claude-credentials-transplant.md` に transplant 手順を記録済
- Chelly プロジェクト側に「credentials 生成 → Shelly 転送経路」の設計タスクを渡す

---

### 🟡 bug #115 — gemini CLI `/auth` 400 (回避策確立、claude #102 と同族)

**現状 (2026-04-20 11:15 JST 実機検証)**: gemini も transplant で完全動作確認。Shelly 内での `/auth` loopback フローは 2 段階で詰む。

**失敗経路**:
1. **xdg-open EACCES**: gemini-cli は auth URL を `spawn('xdg-open', [url])` で開こうとする → `Failed to open browser with error: spawn xdg-open EACCES`。今朝 10:30 頃に置いた `~/bin/xdg-open` ラッパーは chmod +x 済みだったはずだが何かの post-install で権限剥がれた可能性 (要調査、claude transplant 後に /auth 試したので state が汚れてる)
2. **手動ブラウザで URL 開いても 400**: 出力された auth URL (`https://accounts.google.com/o/oauth2/v2/auth?redirect_uri=http://127.0.0.1:41319/oauth2callback&...`) を Chrome にコピペしても Google OAuth サーバーが "要求の形式が正しくありません (400)" を返す。redirect_uri のポート (`41319`) が OAuth client の登録済 URL リストに無いか、loopback redirect がドメインポリシー違反扱いか

claude #102 と同じく、**Shelly 内で OAuth loopback を完結させるのは事実上不可能**。

**✅ 実証済の回避策 (credentials transplant)**:

gemini の認証状態は `~/.gemini/` ディレクトリ**だけ**で完結 (claude の `~/.claude.json` のような $HOME 直下の特別ファイルは不要)。サイズも小さい (110KB tar)。

```bash
# Termux 側 (gemini が動く環境、事前に /auth 完了済)
tar cf /sdcard/Download/termux-gemini-dir.tar -C ~/.gemini .

# Shelly 側
mkdir -p ~/.gemini
cd ~/.gemini && tar xf /sdcard/Download/termux-gemini-dir.tar
gemini              # → "Signed in with Google" で対話プロンプト直行
```

**重要なファイル**:
- `~/.gemini/oauth_creds.json` (~1.8KB) — Google OAuth access + refresh token
- `~/.gemini/google_accounts.json` (~55B) — アカウント紐付け
- `~/.gemini/trustedFolders.json` (~56B) — trust 済フォルダ記録 (これが無いと初回 trust prompt が出る)
- `~/.gemini/settings.json` / `state.json` / `projects.json` — 設定と履歴

**制約**:
- claude #102 と同じく、Shelly をゼロ状態ユーザーに使わせる用途ではない。別環境で `gemini` 認証を完了した人向けの運用
- Google OAuth refresh token の失効条件は Anthropic より緩い想定だが、長期の実運用データはまだ無い
- Termux 側も `@google/gemini-cli` の upstream 変更で破綻する可能性 → 現在 `0.38.2` で動作確認

**🎯 スコープ判断**: bug #102 と同じく **P2**。Shelly での `/auth` 完結は Chelly 側の責務として外す。

**→ sync**:
- README.md の "Bring your own credentials" セクションに gemini 版を追加 (本コミットで対応)
- 2026-04-20-claude-credentials-transplant.md に gemini の手順も追記推奨

---

### bug #103 — サイドバー polling の CPU 連打でターミナル UI 遅延

**発見**: 2026-04-20 実機 logcat 解析 (Ctrl+C / Enter の反応が数秒遅延)
**症状**: Shelly アクティブ中、約 **3 秒ごと** に以下のシーケンスが連発される:
```
LibExtractor: Attempting CLI tools extraction...
LibExtractor: cli-tools.tar.gz: already extracted (...)
LibExtractor: CLI tools extraction done, checking launchers...
TerminalEmulator: execCommand: bash exists=true lib exists=true files=55
ShellyExec: execSubprocess: child pid=XXXXX ...
[Shelly][NativeExec] exec: cd '/data/.../home' && git branch --show-current 2>/dev/null
[Shelly][NativeExec] exec: cat '/data/.../home/.shelly_cwd' 2>/dev/null
```
**原因**: サイドバーの自動更新 polling が git branch / cwd / PORTS / その他を 3 秒毎に複数 execCommand で取得しており、さらに毎回 LibExtractor が冪等チェック (全 lib エントリの存在確認) を走らせる。UI スレッドが詰まってキー入力イベントの処理が遅延する。
**次アクション**:
1. polling interval を 3 秒 → 15 秒に緩和
2. LibExtractor の冪等チェックは app 起動時 1 回でよい、polling ごとに呼ぶ必要なし
3. git branch / cwd / ports を 1 つの複合 exec にまとめる (N+1 問題)
**優先度**: P0 (UX 破綻レベルのレイテンシ)

---

### bug #105 — codex vendor ディレクトリ欠落で Missing optional dependency

**発見**: 2026-04-20 `codex "hello"` 起動時
**症状**: shelly-patcher が codex.js の `spawn(binaryPath, ...)` を `spawn(linker64, [codex_exec])` に書き換えても、codex.js 実行フローが spawn に到達する前に
```
throw new Error(`Missing optional dependency @openai/codex-linux-arm64. Reinstall Codex: ...`)
```
で落ちる。
**原因**: `@openai/codex@0.121.0` の codex.js 84-98 行に、`require.resolve("@openai/codex-linux-arm64/package.json")` に失敗した時の fallback として `path.join(__dirname, "..", "vendor", "aarch64-unknown-linux-musl", "codex", "codex")` の `existsSync` チェックがあり、**両方 false なら throw**。Shelly は `@openai/codex-linux-arm64` を install しない (Android で musl ET_EXEC なので動かない) + vendor ディレクトリも作らない → throw 確定。
**実機で確認した回避**:
```bash
V=~/.shelly-cli/node_modules/@openai/codex/vendor/aarch64-unknown-linux-musl/codex
mkdir -p $V
ln -sf $LD_LIBRARY_PATH/codex_exec $V/codex
```
この symlink で `existsSync` が true になり throw 回避 → shelly-patcher 済 spawn に到達 → codex が起動する。
**次アクション (Shelly 本体)**:
- **A案 (推奨)**: `HomeInitializer.kt` の post-install で `patchCodex` 成功後に vendor symlink を作成
- **B案**: `shelly-patcher.js` の `patchCodex()` に 2 つ目の needle 追加 (`throw new Error(\`Missing optional dependency` → コメントアウト)
**優先度**: P0 (codex 起動不可、hack なしでは動かない)

---

### bug #106 — ペースト複数症状 (bug #97 修正後の別クラスタ)

**発見**: 2026-04-20 ビルド `d613f78c` 実機検証 (セッション中に複数回再現)
**観測された症状 (全 4 パターン)**:
1. **先頭文字欠落** — `mkdir -p $V` → 1 行目丸ごと消滅、`codex --version` → `odex`、`ls -la $F` → `a -la $F`
2. **複数行ペーストの一部消失** — 3 行貼り付けのうち 1 行目が完全欠落、別パターンでは真ん中が飛ぶ
3. **長文コマンドの途中欠損** — `sed -i "s|/tmp/claude|$HOME/.claude-tmp|g" $F` のように 1 行で長いコマンドを貼ると、途中から欠ける or 表示が尻切れ (画面上 `<elly-cli/...` のような truncate 表示)
4. **行頭に `<` 記号が混入** — ペースト後のプロンプト折り返し表示で `<` が行頭に現れる (bash prompt の truncate 表示? 要検証)

bug #97 (改行ごと実行) は修正済だが、**別クラスタのペーストバグ** が残っている。

**仮説** (確度順):
- **A. bracketed-paste END トリガ欠落**: `\C-x\C-b` (begin) は `.bashrc` の bind で有効化されているが、`\e[201~` (end) が IME commitText 境界で切断され、bash が「ペースト中」状態のまま次の入力を wait → 一部バイトが fallthrough。bug #97 follow-up の副作用の可能性
- **B. Samsung Keyboard の `setComposingText` → `commitText` 境界問題**: DEFERRED.md bug #98 の Samsung Keyboard / CJK commitText ケース。長いペーストが 1 回の commitText ではなく複数回に分割されて届き、pasteViaEmulator の閾値判定 (16 chars) が誤動作
- **C. bug #91 修正 `pasteViaEmulator` 集約の不完全さ**: 全経路が emulator.paste() に集約されているはずだが、IME 固有の経路 (古い Android setComposingRegion?) が取り漏れている
- **D. 端末 ANSI エスケープの余剰**: `\<` の混入はプロンプトのescape処理漏れでアプリ側の描画の話。実際に bash に届いている内容とは別問題かも

**次アクション** (デスクトップ版で):
1. TerminalView.java の `ShellyPaste:` 診断ログ (bug #97 修正時導入) を全ペースト経路で grep 出力し、raw bytes / sanitized bytes / 送信 bytes の 3 点を比較
2. Samsung Keyboard 以外 (Gboard) で再現テストして IME 固有か切り分け
3. DECSET 2004 gate が TUI 外 (bash readline) に wrap を送る実装になっているか `paste()` の分岐を再検証
4. bug #98 のエッジケース 3 件と統合検討

**優先度**: **P0** (今日のデバッグ作業中に頻発、v0.1.0 ブロッカー。ターミナルでまともなコマンドを打てないレベル)

---

### ✅ bug #97 follow-up — ペースト時に改行ごとに実行されるリグレッション (修正中: TerminalEmulator.java + HomeInitializer.kt BASHRC_VERSION 27)

**発見**: 2026-04-17 v0.1.0 RC 実機テスト (更新インストール)
**症状**: 複数行ペーストが bracketed-paste で wrap されず、`\n` → `\r` 置換で 1 行ずつ bash に到達 → 1 行ずつ Enter として実行される。ユーザー側では「ペーストすると 2 行目以降がコマンドとして誤実行」に見える。ログは `ShellyPaste: paste(raw=18, sanitized=17, nl=1, bracketed=true, preview="echo one↵echo two")` と出るが、`bracketed=true` は **DECSET 状態の診断用ログ**で実際の wrap 挙動とは別もの → 誤解を誘発。
**原因**: bug #97 root fix (`TerminalEmulator.paste()` の `text.replaceAll("\r?\n", "\r")`) は「ESC 漏れを防ぐため wrap を諦める」という意図的なトレードオフだった。問題は readline dispatch が `\e[200~` キーシーケンスの ESC (0x1B) を meta-prefix として swallow してしまうことで、`[200~` がリテラル文字として bash に流れ command not found 祭りになる、という bionic bash 5.3 固有の挙動。
**修正**: 入口の keyseq を ESC-free に変更 + 周辺 3 件の P0/P1 を同時対応:
- `TerminalEmulator.paste()`: DECSET 2004 gate で分岐。(a) readline guest → `\C-x\C-b` (0x18 0x02) + payload + `\e[201~`。(b) TUI (vim/less/nano) → `\r?\n → \r` fallback。
- `HomeInitializer.kt`: .bashrc に `bind '"\C-x\C-b": bracketed-paste-begin' 2>/dev/null` を emacs / vi-insert / vi-command 各 keymap に追加。BASHRC_VERSION 26 → 27。
- `rl_bracketed_paste_begin` は呼び出し後 `rl_read_key` で直接バイトを読みながら `\e[201~` を探す実装 (readline/kill.c `_rl_bracketed_text`) なので、END 側の ESC は dispatch を通らず swallow されない。
**並列レビューで検出した周辺問題 (この修正で同時対応)**:
1. **P0 候補 — clipboard 内 `\e[201~` による command injection** → line 2649 の既存 sanitize (`text.replaceAll("(\u001B|[\u0080-\u009F])", "")`) が ESC を strip 済みなので mitigate されている。security invariant としてコメント追記。
2. **P1 — vi-mode で `\C-x\C-b` が unbound** → `bind -m vi-insert` / `bind -m vi-command` 追加済み。
3. **P1 — vim/less 等 TUI の foreground に wrap を送ると `\e[201~` が insert mode を exit して破壊的操作** → DECSET 2004 gate で TUI には fallback 経路を使う。
**残る既知の制約 (v0.1.0 では許容、v0.1.1 以降で再検討)**:
- **SSH / docker exec / sudo 経由のネスト bash**: remote bash は DECSET 2004 を advertise するので gate 通過、しかし `\C-x\C-b` bind は remote 側に無いので unbound → readline が discard → payload が dispatch に流れ line-by-line 実行 (旧 bug #97 挙動と同等、リグレッション無し)。将来的には `bind` を送信して remote に一時 install する手もあるが、SSH セッション確立検出が難しいので保留。
- **古い tmux / immortal session で BASHRC_VERSION < 27 の .bashrc を保持しているケース**: shell 再起動で解消。ドキュメントに known limitation として追記検討。
**副次効果**: 複数行 compound 構文 (`for…done`, here-doc, 関数定義) が atomic に貼り付け可能に復活。ユーザーが Enter を押すまで実行されない標準ブラケットペーストの挙動を取り戻す。
**レビュー**: 3 並列エージェント (source-code verification / edge-case hunt / implementation-bug hunt) で妥当性確認済み。
**優先度**: P0。再ビルド後実機検証で動作確認してから v0.1.0 確定。

---

### ✅ bug #91 — ペースト時にコマンドが改行で分割される (修正済: 527a5d3a, 1e976712, bee63869)

**発見**: 2026-04-16 Codex 手動パッチ検証中
**症状**: 長い単一行シェルコマンドをペースト経由で送ると、bash が途中で Enter を押されたように受け取って中途実行する。先頭に `<` 混入、先頭バイト欠落も観測。
**根本原因**: IME の commitText が paste 由来の複数行テキストを `sendTextToTerminal` の per-char ループに流していた。ループ内で `\n → \r` 変換されて各 CR が PTY に即送信されて bash が逐次実行。CRLF 入力の場合は `\r\r` 列になっていて空コマンドと解釈される問題も。
**修正内容**:
- 527a5d3a: IME commitText の multi-line 分岐を追加して `mEmulator.paste()` 経由に変更。TerminalEmulator.paste() を DECSET 無視で常時 bracketed-paste wrap、CRLF → LF 正規化に変更。
- 1e976712: Session C の audit 推奨設計 (`pasteViaEmulator` ヘルパー) を TerminalView 側に追加。middle-click paste も共通化。
- bee63869: HomeInitializer の .bashrc 生成に `bind 'set enable-bracketed-paste on'` を追加、BASHRC_VERSION を 20 に bump。
**優先度**: 元 P0。解決済み → v0.1.0 に含まれる。

---

### ✅ bug #92 — `/sdcard` 上のシェルスクリプトが読み込み不可 (修正済: d7a91a7e)

**発見**: 2026-04-16 Wave L 実機検証 (手動 codex patch 作業中)
**症状**: Shelly ターミナルから `/sdcard/Download/*.sh` を `source` / `.` / `cat` のいずれで読もうとしても `Permission denied`。
```
~$ source /sdcard/Download/patch-codex.sh
libbash.so: /sdcard/Download/patch-codex.sh: Permission denied
~$ cat /sdcard/Download/patch-codex.sh > ~/patch.sh
coreutils: /sdcard/Download/patch-codex.sh: Permission denied
```
**原因**: Android Scoped Storage (API 30+) と FUSE マウント。通常の Android アプリは `READ_EXTERNAL_STORAGE` だけでは `/sdcard` を直接 `open(2)` 出来ない。MediaStore / SAF 経由か、`MANAGE_EXTERNAL_STORAGE` (all-files-access) が必要。現在 `AndroidManifest.xml` は `READ_EXTERNAL_STORAGE` + `WRITE_EXTERNAL_STORAGE` のみで、Expo SDK 54 の既定 targetSdk は 34 なのでレガシー権限は無効。
**影響**: ADB 経由で `adb push <file> /sdcard/Download` → Shelly 側で source して実行、という**標準のデバッグ / patch 投入ワークフローが完全に詰まる**。本日の手動 codex patch 検証で実際に足止めされた。
**推奨修正案** (コスト順):
1. **(a) MANAGE_EXTERNAL_STORAGE 追加** — `app.config.ts` の `permissions` 配列に追加 + 初回起動で `Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION` Intent を投げる Modal。Play Store 非配布 (GitHub Releases / F-Droid) なので審査制約は低い。実装 30 分。**最速。**
2. **(b) SAF ベースの「ファイルをインポート」UI** — `Intent.ACTION_OPEN_DOCUMENT` で `~/imported/` にコピー。ユーザーが都度選択。スクリプト用途には摩擦が大きいが最も行儀が良い。
3. **(c) `~/shared/` シンボリック or JNI bridge** — 別アプリから Shelly の private data dir に書く手段が無いため実質不可 (ADB push なら可だが `/sdcard` 経由の利便性が無くなる)。
**採用**: **(a) MANAGE_EXTERNAL_STORAGE 追加**。d7a91a7e で実装済み。
**実装内容**:
- `app.config.ts` の `permissions` 配列と `android/app/src/main/AndroidManifest.xml` の両方に `MANAGE_EXTERNAL_STORAGE` を追加
- `TerminalEmulatorModule.kt` に `hasAllFilesAccess()` と `requestAllFilesAccess()` を expose (`Environment.isExternalStorageManager()` + `Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION` Intent)
- `lib/first-launch-setup.ts` の `runFirstLaunchSetup` で毎起動時に `ensureAllFilesAccess()` を呼び、未付与なら Settings 画面を開く
**優先度**: 元 P0。解決済み → v0.1.0 に含まれる。

---

### ✅ bug #93 — `bash` コマンドが PATH 外 (修正済: 8f44e01c)

**発見**: 2026-04-16 Codex 手動パッチ検証中
**症状**: Shelly は Plan B で bash を libbash.so として linker64 経由で起動しているため、`bash` という名前の exec が PATH 上に存在しない。`bash script.sh` / `#!/usr/bin/env bash` shebang が軒並み動かない。
**修正内容** (Session B, 8f44e01c):
- HomeInitializer.kt に `$HOME/bin/bash` wrapper を配置 (proot wrapper と同じパターンで linker64 経由で libbash.so を起動)
- `$HOME/bin` は既に PATH 先頭に通っている
**優先度**: 元 P1。解決済み → v0.1.0 に含まれる。

---

### ✅ bug #94 — ペースト経路の根本設計見直し (調査完了 + 実装済み)

**発見**: 2026-04-16 Wave L レビュー (bug #27 / #58 / #81 / #91 が全部ペースト経路由来と判明)
**症状**: ペーストだけで独立バグが 4 件 (先頭バイト欠け / 末尾残留 / 先頭 `:` 混入 / 改行分割)。根本原因は**ペースト経路が 5 つ並列に存在し、それぞれで CR/LF 正規化と bracketed-paste ラッピングの扱いがバラバラ**。
**調査結果**: `docs/superpowers/specs/2026-04-16-paste-pipeline-audit.md` に 5 経路のマッピング + `TerminalEmulator.paste()` 1 点集約の推奨設計を記載 (Session C commit 9f70d3ac)。
**要点**:
- Funnel α (IME commitText 経由) と Funnel β (`TerminalEmulator.paste()` 経由) の 2 本が併存
- Funnel α は `\n→\r` のみで CRLF を collapse しないため、multi-line paste が `\r\r` 列になる → bug #91 の有力仮説
- bracketed-paste wrap は Funnel β にしか無い
**実装結果** (Session A, 1e976712):
- TerminalView に package-private な `pasteViaEmulator(String)` ヘルパーを追加
- `commitText` の multi-line 分岐 + middle-click paste を全部このヘルパー経由に集約
- emulator.paste() は bracketed-paste を DECSET 無視で常時強制 ON (527a5d3a)
- .bashrc に readline bracketed-paste bind を追加 (bee63869)
**優先度**: 元 P0 調査。解決済み → v0.1.0 に含まれる。

---

### ✅ bug #95 — Wave L の post-install sed patch が走らない (修正済: 8f44e01c)

**発見**: 2026-04-16 Wave L 実機検証
**症状**: HomeInitializer.kt の post-install ジョブで codex.js に sed patch を当てる処理があるが、実機で `grep -c shelly-proot codex.js` が 0 を返す = patch が実行されていない。
**修正内容** (Session B, 8f44e01c):
- post-install 内のログを `~/.shelly-cli/install.log` に書き出し、各ステップ (npm install start/end, codex.js exists check, sed patch exit code, verify) をトレース可能に
- sed patch 適用後に `grep -q 'shelly-proot'` で検証してログ出力
- 背景ジョブを同期的な手順に戻し、npm install 完了を待ってから patch
**優先度**: 元 P1。解決済み → v0.1.0 に含まれる。

---

### ✅ bug #73 — Sidebar repo のパス正規化漏れ (修正済: 0687fca3)

**発見**: 2026-04-15 Phase 6-A Test 5-2 logcat 解析
**症状**: ユーザーが `~/Shelly` を ADD REPOSITORY 追加 → 内部で Termux 時代のパスに展開される / 存在しないパスが ghost entry として残る。
**修正内容**:
- normalizePath は既に Wave H で Shelly HOME を参照するように修正済み (bug #43)
- 0687fca3: Sidebar の ADD REPOSITORY モーダルで readDirEntries 経由の親ディレクトリ probe を追加。basename が実在するかを確認してから addRepo を呼び、存在しない場合は Alert "Directory not found" を出す。
- bug #70 修正 (4fac02d0) により、git status 経由での存在確認も信頼できる動作に戻った。
**優先度**: 元 P1。解決済み → v0.1.0 に含まれる。

---

### ✅ bug #74 — 空履歴で ↑ を押した時の無反応 UX (修正済: HomeInitializer BASHRC_VERSION 21)

**発見**: 2026-04-15 Phase 6-A Test 5-2
**症状**: bash 起動直後で履歴が空の状態で action bar の ↑ を押しても画面が無変化。ユーザー視点では「ボタン壊れてる?」と混乱する。実際は `\x1b[A` を送信しており bash 側が無反応なだけ (後で `echo hello` 等を実行してから ↑ を押せば正常復元される)。
**修正方針**: action bar 側で履歴状態を知る手段はないので、(a) 軽いベル音/ハプティック、(b) あるいは初回 bash 起動時に `HISTFILE` を明示作成して履歴機能をアクティブ化、のどちらか。
**優先度**: P3 (仕様通り動作しているため出荷可能。出荷後改善)

---

### ✅ bug #70 — Sidebar の ls/git 実行が shell 経由で exit=0 stdout=0chars を返す (修正済: 4fac02d0)

**発見**: 2026-04-15 Phase 6-A Test 4 実機検証
**症状**: shell 経由の execCommand が exit=0 stdout=0chars を返し、Sidebar / FileTree / GitStatusBadge / PORTS のすべての読み取り機能が壊れていた。
**真の原因判明 (2026-04-16)**: `shelly-exec.c` の `execSubprocess` read loop が **non-blocking read の EAGAIN を EOF として誤認識** していた。`if (n <= 0) stdout_eof = 1` で n<0 (EAGAIN) と n==0 (EOF) を同列扱い。子プロセスが少し遅れて書き込む (bash + 小さい command は fork から書き出しまで数 ms 遅延がある) と、select が false positive で wake → read が EAGAIN → 親が EOF 判定 → 空 buffer 返却。
**修正内容** (4fac02d0):
- `n == 0` → 真の EOF として eof フラグを立てる
- `n < 0` + errno が EAGAIN/EWOULDBLOCK/EINTR → spurious wake として retry
- `n < 0` + それ以外の errno → 致命的エラーとして eof 扱い
- stdout / stderr 両方に適用
**影響**: bug #36 / #70 で「JNI に切り替える」ワークアラウンドをしていた機能の多くは、実は shell 経由の execCommand でも動作するようになる。FileTree / Sidebar / GitStatus / auto-savepoint 等の shell 経由読み取りが復活。
**優先度**: 元 P0。解決済み → v0.1.0 に含まれる。

---

### ✅ bug #69 — Sidebar REPOSITORIES に Mock のダミーが表示され切替不能 (修正済: Wave F fdd4f0db)

**発見**: 2026-04-15 Phase 6-A Test 2 (リポジトリ切替) 実機検証
**症状**: サイドバーに SHELLY V9.2 / NACRE / LLM-BENCH-V2 の 3 ダミーが表示されるがタップしても何も起きない。
**修正内容** (Wave F fdd4f0db): Mock dummy 分岐を削除して、repo 0 件時は空状態 UI ("No repositories yet. Tap + ADD REPOSITORY to browse your code.") に置き換え済み。
**優先度**: 元 P0。解決済み → v0.1.0 に含まれる。

---

### ✅ bug #68 — AI ペインの Local LLM が server running 状態を検知せず "not enabled" エラー (修正済: Wave F fdd4f0db)

**発見**: 2026-04-15 Phase 6-A Test 1 (LLM ローカル 1 往復) 実機検証
**症状**: AI ペインでプロバイダを Local に切替え → "Error: Local LLM is not enabled. Enable it in Settings → Local LLM."
**修正内容** (Wave F fdd4f0db): `hooks/use-ai-pane-dispatch.ts:272-284` で `settings.localLlmEnabled` トグル参照を廃止し、`settings.localLlmUrl` がセットされているかだけをゲートに変更。Plan B 以降は Setup 画面の Start/Stop が直接 `localLlmUrl` を更新するので、Setup で RUNNING なら AI ペインでも即使える。
**確認**: 2026-04-16 Session A で `use-ai-dispatch.ts` が旧チャット画面用の dead code であることを確認 (どこからも import されていない)。新しい AI ペイン経路 (use-ai-pane-dispatch.ts) は URL チェックのみ。
**優先度**: 元 P0。解決済み → v0.1.0 に含まれる。

---

解決済み:
- ✅ **#27** ペースト末尾残留 (Wave B: commitText の二重フラッシュガードを mLastFinishFlush 比較に修正、TerminalView.java)
- ✅ **#58** ペースト先頭 `:` 混入 (Wave B: mShadow/mLastCommitAt を外側クラスに昇格、middle-button paste で sync)
- ✅ **#63** vim 脱出不可 (Wave C: onWindowFocusChanged で InputMethodManager.restartInput、診断ログ追加)
- ✅ **#93** bash コマンドが PATH 外 ($HOME/bin/bash ラッパー追加、BASHRC_VERSION 19、HomeInitializer.kt)
- ✅ **#95** codex.js sed patch が post-install 内で走らない (install.log 追記+sed exit code 検証+patch 適用確認ログ、HomeInitializer.kt)

---

## P1 — v0.1.1 で対応推奨

### CC schema-diff watcher を updater に組み込む

**発見**: 2026-05-20 Claude Code 2.1.143+ Bash tool 追従調査中

**目的**: Claude Code の更新で Bash / Read / Edit などの tool contract、
permission mode、sandbox flag、payload 形式が変わった時に、Shelly の
runtime updater が無自覚に promote して壊すのを防ぐ。

**実装方針**:
1. `@anthropic-ai/claude-code` パッケージに含まれる `sdk-tools.d.ts` を
   Shelly repo に snapshot する。
2. updater の staging → promote に、前回 snapshot と候補 version の
   `sdk-tools.d.ts` diff を挟む。
3. コメント差分だけで落とさないよう、TypeScript AST から JSON Schema
   相当へ正規化して比較する。
4. Bash / Read / Edit / permission / sandbox / output path など既知 critical
   schema に breaking diff が出た場合は promote を保留し、commit 可能な
   changelog を生成する。
5. behavior 層として headless `claude -p` smoke を 1-2 本追加し、
   timeout、`persistedOutputPath`、`backgroundTaskId` など実際の返り値を
   assert する。
6. binary 層として `claude --version` の major/minor 変化を
   `breaking_versions.txt` と突き合わせ、未知 major/minor は手動レビューを
   強制する。

**Why not now**: 現在は Claude Bash tool の実機 failure path 切り分けが
優先。v172 native exec trace の結果で直す/ラッパーへ切り替える判断を先に
行う。

**優先度**: P1 (Claude Code 更新追従の再発防止)
**見積**: 1-2 日。AST 正規化と updater promote gate の接続が主作業。
**→ sync:** Claude update notes / release checklist

---

### bug #135 — gpg cascade runtime deps (libgcrypt + chain) — v5.1.1

**発見**: 2026-04-27 build #746 実機検証
**症状**: bug #132 で libbz2 を bundle して unzip は動くようになったが、gpg は次の missing dep:
```
CANNOT LINK EXECUTABLE ".../gpg": library "libgcrypt.so" not found
```
unzip / nano / その他は動作確認済み。gpg だけ cascade。

**未解決の dep chain (推定)**:
```
gpg → libbz2          ✅ bundle 済 (#132)
gpg → libgcrypt       ❌ 次にこける (確認済)
libgcrypt → libgpg-error  ❌ 次の次の可能性
gpg → libassuan       ❌ gpg-agent との IPC 用、必須
gpg → libksba         ❌ X.509 / S/MIME (CMS)
gpg → libnpth         ❌ threading
gpg → libz            ✅ libz1.so で既に bundle 済
```

**修正方針 (v5.1.1)**:
1. Termux apt から `libgcrypt` / `libgpg-error` / `libassuan` / `libksba` / `libnpth` の各 .deb を順次 extract
2. CI workflow の bug #128/#130 と同じ table-driven loop に追加
3. LibExtractor.kt に対応 mapping
4. 各 lib も DT_NEEDED の cascade 持つので、build → fail → 不足 lib 追加 を 2-3 cycle 想定
5. APK サイズ +5-10 MB

**v5.1.0 影響**: gpg 動かないが core dev workflow には影響なし (signed commit が出来ないだけ)。release notes に "gpg available in v5.1.1" と記載済。

**優先度**: P1 (v5.1.1 の主要項目)
**見積**: 1-2 build cycle、~1-2 時間

---

### bug #134 — process.execPath = linker64 path (Node CLI launcher pattern 全般)

**発見**: 2026-04-27 gemini health check 調査中
**症状**: Shelly の node は `linker64 /node ...` 経由で起動するため、`/proc/self/exe` が `/system/bin/linker64` を返す。Node が `process.execPath` を `/proc/self/exe` から決定するので、**`process.execPath = "/system/bin/linker64"`** になる。

任意の Node CLI が launcher pattern (`spawn(process.execPath, [flags, bundle, ...args])`) で self-relaunch すると、`spawn("/system/bin/linker64", ["--max-old-space-size=...", bundle, ...])` になり、linker64 が `--max-old-space-size=` を unknown flag として `error: expected absolute path: "..."` で reject。

**現状の bypass**:
- gemini: bash function `gemini()` と health check 両方で `GEMINI_CLI_NO_RELAUNCH=true` set + 直接 node に `--max-old-space-size=5557` を渡す (commit 527efd5b で済)
- claude: 該当しない (cli.js 直 invoke、relaunch しない)
- codex: 該当しない (native binary)
- npm: 大半 OK、一部 hook で起動失敗の可能性 (確証なし)

**潜在的影響**: 未知の node CLI / npm package の postinstall script で再発の可能性。今回 user 報告の freeze cascade (Claude Code が isomorphic-git 経由で workaround) も間接的にこの bug が引き金。

**構造的修正方針 (v5.1.1+)**:
1. **Option A**: node binary を patch して `process.execPath` を env var (例: `SHELLY_NODE_REAL_PATH`) から override
2. **Option B**: thin wrapper binary (Kotlin or C) を `~/bin/node` に置き、execve で `/proc/self/exe` を正しい path に偽装してから linker64 経由で本体起動
3. **Option C**: shelly-musl-exec のように direct mmap でロード、linker64 を介さない (大幅 rework)

A が最小コスト、B が cleanest、C が radical。Codex review で意見聞きたい。

**v5.1.0 影響**: gemini bypass 済みなので default user に影響なし。Recovery button が safety net。

**優先度**: P1 (構造的 root cause、v5.1.1 で対処望ましい)
**見積**: A=4h, B=1-2 day, C=3-5 day

---

### bug #121 — paste marker file: app-home injection + forceTuiSource log (post-HN polish)

**発見**: 2026-04-25 Codex review of d9df5312
**症状**: build #709 の paste marker file 検出が `shellPid=unknown` で fail (instanceof TerminalSession が runtime で false)。build #710 で `mSession.getShellPid()` 直接呼び + hardcoded HOME fallback で対応 → 動作確認済み (#710 install 後)。ただし Codex 指摘の通り、構造的に脆弱:

1. **hardcoded `/data/user/0/dev.shelly.terminal/files/home`** は work profile / multi-user / fork 名変更で壊れる
2. **forceTuiSource ログ不足**: marker hit が dynamic HOME 経由か hardcoded fallback 経由か区別できない → diagnostics 弱い

**修正方針 (post-HN)**:
1. **Kotlin から TerminalEmulator construct 時に app home を inject**: `setShellyHome(File)` メソッド追加、`isShellyPasteForceTui()` がそれを優先使用
2. **forceTuiSource 診断**: ログに "dynamic" / "hardcoded" / "injected" の出所を含める
3. **shellPid=0 の根本原因調査**: なぜ instanceof が false になったか (Kotlin/Java vtable / R8 obfuscation / RN bridge wrap?) — 当面は dynamic dispatch で回避できてるが、根本解明は望ましい

**現状**: HN day 1 リリースは hardcoded fallback で動作する。post-HN で構造化。

**優先度**: P1 (機能は動いてる、技術的負債の解消)
**見積**: 30-60 分 (Kotlin から path inject + 診断ログ追加)

---

### ✅ bug #120 — Claude Code 自動追従: verified runtime + staged npm probe

**発見**: 2026-04-25 Codex product review
**症状**: 以前は `@anthropic-ai/claude-code` を最後の pure-JS 形に固定していたため、npm 最新追従が止まっていた。理由は claude-code の Bun SEA 化で legacy `cli.js` patch が効かなくなるため。

**既存インフラ (既に 80% ある)**:
- `__shelly_bg_cli_update` の staging → health-check → atomic promote pipeline
- `$HOME/.shelly-cli/` (current) / `$HOME/.shelly-cli.staging/` / `$HOME/.shelly-cli.prev/` / `$libDir/node_modules` (bundled golden)
- `claude()` bash function の 3-tier dispatch (auto → prev → bundled)

**対応**:
- `shelly-runtime-update.js` が Claude Code musl runtime を newest-first に取得し、ELF shape check + `--version` smoke 後に `~/.shelly-runtime/claude/current` を切り替える。
- `claude()` は verified runtime をデフォルトにし、APK-bundled musl runtime と legacy cli.js tiers を fallback として残す。
- `__shelly_bg_cli_update` は `@anthropic-ai/claude-code@latest` / Gemini latest / Codex latest を staging に install し、compat hook 適用後に 3 CLI の `--version` probe が通った場合だけ live tree に昇格する。
- `.failed-versions` cooldown により、probe で壊れていると判定した upstream version を毎 launch 再取得し続けない。network failure は poison しない。

**2026-05-13 更新**:
- Claude bare TUI は v119 実機で native musl Bun SEA foreground route だけが描画まで到達。Node/extracted tiers は TUI 前に hang するため、bare `claude` の default は native のまま維持。
- v120 で Shelly HOME の Claude workspace trust/onboarding state を `~/.claude.json` に事前 seed し、post-login trust prompt で Bun SEA が segfault する経路を避ける。`shelly-doctor` に Claude HOME trust summary も追加済み。
- `SHELLY_AUTO_UPDATE_CLIS=1` の再有効化は見送り。v101 で foreground TUI への background updater/Bun native log 混入を止めるため `0` にした経緯があり、hermetic updater/log isolation なしで戻すと regression になる。

**現状**: Claude trust auto-seed は v120 実装済み、実機 `/login` 再検証待ち。latest 自動追従の自動起動は P2 に再 defer。

**優先度**: v120 trust seed は実機検証待ち / auto-update 再有効化は P2
**見積**: 実機 smoke 15-30 分、auto-update isolation は別途

---

### bug #118 — exec-wrapper: PATH-resolved ELFs skip linker routing (HIGH, audit 2026-04-22)

**発見**: 2026-04-22 Codex security audit of `modules/terminal-emulator/android/src/main/jni/exec-wrapper.c`
**症状**: `execvp()` / `execvpe()` の rewrite 経路で、PATH 解決後の絶対パスが ELF だった場合に `should_linker_exec()` の判定をスキップして `orig(file, argv)` (linker64 を経由しない直 exec) に流れる経路がある。targetSdk >= 29 で SELinux W^X が有効な app-data ELF だと EACCES になり得る。

**現状**: 実機では `claude / codex / gemini` の 3 CLI とも shebang script + bash function dispatch なので、PATH 経由の絶対パス ELF を直接 exec する経路は trigger していない。bionic 側 LD_PRELOAD は `should_linker_exec()` 経由で正しく linker64 routing される。

**修正方針**:
1. `execvp()` / `execvpe()` の **PATH 探索結果に対しても** `should_linker_exec()` を再評価し、ELF なら linker64 経由で再 exec (rewrite が起きていないパスも対象)
2. PATH 探索を内製化するか、`execve()` の rewrite path 経由に統一する

**優先度**: P1 (現状 trigger していないが、今後 PATH 経由 ELF exec を増やすときに踏む)
**見積**: 1-2h (修正 + 既存 exec 経路全部で smoke test)

---

### bug #119 — exec-wrapper: is_elf() TOCTOU window (HIGH, audit 2026-04-22)

**発見**: 2026-04-22 Codex security audit
**症状**: `is_elf(path)` で `open(path, O_RDONLY)` → `read(magic)` → `close()` した後に `execve(LINKER64, [LINKER64, path, ...])` を呼ぶ間に、攻撃者が path を symlink で別ファイルに差し替えると、is_elf 判定済みのつもりが別 binary を linker64 経由で起動できる可能性。
**条件**: 攻撃者が Shelly の app-data ディレクトリ書き込み権限を持っている必要があるので、現状単独では trigger 不能。ただし他の脆弱性 (e.g. パスインジェクション) と組み合わせると weaponize される。

**修正方針**:
1. `open(path, O_RDONLY|O_CLOEXEC|O_NOFOLLOW)` で fd を保持し、その fd から ELF magic / `fstat` を検証したうえで、`linker64 /proc/self/fd/N <args...>` で起動する (TOCTOU 不能 + 既存 linker64 routing を維持)
2. `fexecve()` は linker64 経由を bypass して Android app-data exec 制限に再衝突する可能性があるため、別途検証できるまで修正候補から外す
3. Android 33+ で `/proc/self/fd/N` 経由 exec に追加権限制約がないか実機確認すること

**優先度**: P1 (defense in depth、現状単独 trigger 不能)
**見積**: 2-3h (open flag 変更 + linker64 invocation 経路書き換え + Android 33+ で `/proc/self/fd` permission 検証)

---

### bug #122 — Shelly Doctor UI dashboard (Codex AnyClaw review 2026-04-25)

**発見**: 2026-04-25 Codex AnyClaw 比較レビュー
**動機**: AnyClaw は health/auth/CLI version/proxy 状態を 1 画面 dashboard で出している。Shelly は `shelly doctor` を CLI で持っているが UI 化されていない。HN ローンチ後にユーザーが「動かない」と言ってきたとき、screenshot 1 枚で診断できると support コストが激減する。

**スコープ**:
- ContextBar に小さな ❤️ アイコン (緑/黄/赤) — クリックで Doctor pane を open
- Doctor pane の表示項目:
  - **CLIs**: claude / codex / gemini それぞれの `--version` + 最終 smoke 結果 + 最終 update 時刻
  - **Auth**: `~/.claude.json` / `~/.codex/auth.json` / `~/.gemini/oauth_creds.json` の存在 + 期限 (token expiry が分かる場合)
  - **Runtime**: BASHRC_VERSION, `$HOME/.shelly-cli/` channel (stable/latest), proot rootfs OK
  - **Storage**: `MANAGE_EXTERNAL_STORAGE` 取得状態, `/sdcard` write probe
  - **Network**: DNS / CA / proxy detection
  - **Last error**: `~/.shelly/last-error.json` (新規) — 直近の CLI 起動失敗ログ

**実装ノート**:
- `shelly doctor --json` を追加 (既存 CLI を JSON 出力に拡張)
- AIPane と並列の DoctorPane を pane-registry に追加
- 24h 毎に background tick で health 再計測 (バッテリー impact 注意)

**優先度**: P1 (v4.3.1)
**見積**: 1 日 (CLI extension 2h + pane UI 4h + ContextBar widget 2h)

---

### bug #123 — Bootstrap state machine refactor (HomeInitializer.kt 肥大化)

**発見**: 2026-04-25 Codex AnyClaw レビュー
**症状**: `HomeInitializer.kt` (1500+ 行) と `.bashrc` 生成ロジックが密結合で、phase boundary が曖昧。BASHRC_VERSION up のたびに想定外箇所が壊れる (build #693 〜 #712 のリグレッション系列)。

**修正方針 (Codex 提案)**:
1. **Phase 分離**: bootstrap → install → auth → health → server start を独立 Kotlin class に
2. **State file**: `$HOME/.shelly/bootstrap-state.json` に各 phase の last-success-version + timestamp を記録
3. **Phase logging**: `[ShellyBootstrap][install] start` / `done` を logcat に明示的に出す
4. **Idempotent re-entry**: 部分失敗からの再開を確実に

**注意**: 動いている部分には極力触らない。リファクタは v4.4 (HN 後 1-2 週) に隔離ブランチで。build #712 級のリグレッション再発を絶対避ける。

**優先度**: P2 (v4.4.0)
**見積**: 2-3 日 (設計 1 日 + 実装 + 全 BASHRC フロー回帰テスト)

---

### bug #124 — Node compat preload shim (NODE_OPTIONS=--require)

**発見**: 2026-04-25 Codex AnyClaw レビュー (AnyClaw の bionic-compat.js)
**動機**: Android bionic 上での Node 互換差分 (TLS / fs / signal 等) を 1 か所で吸収できれば、CLI ごとの個別 patch (`patchClaude` / `patchCodex` / `patchGemini` の sed 群) が減らせる。

**慎重論**:
- bug #117 Path A (musl libexec_wrapper) で Claude Bun SEA が解決すれば、shim の必要性は下がる
- `NODE_OPTIONS=--require` は **全 child node プロセスに伝播** する。ユーザーが書いた script にも効くので、副作用が読めない
- 段階導入: まず Gemini だけに opt-in `SHELLY_USE_NODE_COMPAT_SHIM=1` で試す → 1 週間 telemetry → 全展開判断

**修正方針**:
- `$HOME/.shelly/node-compat.js` に必要最小限の polyfill (現在の sed patch を JS 化)
- HomeInitializer.kt で生成
- 各 CLI runner で `NODE_OPTIONS=--require=$HOME/.shelly/node-compat.js` を `_run` env に注入 (opt-in)

**優先度**: P2 (#117 Path A の結果次第で取りやめも検討)
**見積**: 1 日 + telemetry 1 週

---

### bug #125 — Foreground service オンボーディング UX

**発見**: 2026-04-25 Codex AnyClaw レビュー
**症状**: AnyClaw は foreground service / Doze 除外を初回起動時に明示的に説明している。Shelly は既に foreground service は持っているが、ユーザーへの説明 UX がない → Samsung 系のバッテリー最適化で kill されることがある。

**修正方針**:
- 初回起動時の `first-launch-setup.ts` に Step を追加: 「バッテリー最適化から除外してね、理由は CLI が長時間動くから」+ 設定アプリへの直接 Intent
- Settings → System → "Battery exemption status" 表示 (Doctor pane 候補)

**優先度**: P3 (HN 後にユーザーフィードバックで kill 報告が来てから対応)
**見積**: 半日

---

### bug #76 — Codex CLI が起動しない (optional native dep 欠落 + sed patch 未適用)

**発見**: 2026-04-15 Phase 6-A CLI 動作確認
**症状**: `codex` 実行時に以下のエラー:
```
Error: Missing optional dependency @openai/codex-linux-arm64.
Reinstall Codex: npm install -g @openai/codex@latest
```
Wave L インストール後の新しい症状:
```
error: "/data/data/dev.shelly.terminal/files/home/.shelly-cli/node_modules/@openai/codex-linux-arm64/vendor/aarch64-unknown-linux-musl/codex/codex" has unexpected e_type: 2
```
**原因**: (1) `@openai/codex` はプラットフォーム固有のネイティブバイナリを optional deps として持ち、Android では `--include=optional --os=linux --cpu=arm64` を渡さないと install されない → Wave L で修正済。(2) 静的リンク ET_EXEC aarch64 バイナリは Android の mmap_min_addr 制限で直接 exec 不可 → Wave L で Alpine minirootfs + proot wrapper を追加し、codex.js に sed patch を当てて `spawn("proot", ...)` に書き換える方針。
**Wave L 実機検証 (2026-04-16)**:
- ✅ Alpine rootfs 展開成功 (`~/.shelly-rootfs/etc/alpine-release` 存在)
- ✅ proot wrapper 配置成功 (`~/bin/proot` 存在、PATH 通り)
- ✅ codex 関数定義は `termux-libs/node codex.js` を直接呼ぶ形 (正しい。sed patch された codex.js 内部で proot を spawn する設計)
- ✅ npm install で codex.js + optional dep インストール完了
- ❌ **sed patch が走っていない** (`grep -c shelly-proot codex.js` → 0)
- ❌ 結果として codex.js は proot を経由せず直接 ET_EXEC を spawn → `unexpected e_type: 2`
**追加の原因推定**: HomeInitializer の post-install ジョブ内にある sed patch ブロックが、(a) 背景ジョブ (`( __shelly_bg_cli_update & )`) の中で早すぎるタイミングで走っていて npm install 完了前に codex.js を見に行ってスキップしている、または (b) `grep -q 'shelly-proot'` ガードの初回条件が誤判定、または (c) 背景ジョブ自体が起動していない。
**手動パッチ検証 (進行中)**: `sed -i 's|spawn(binaryPath,|spawn("proot",[binaryPath.replace(process.env.HOME,"/root"),|' codex.js` でパッチを当て、proot 経由で起動するかを確認中。手動パッチが動けば post-install ロジックのタイミング修正だけで本修正可能。
**修正方針**:
1. post-install 内の sed patch ブロックを npm install 完了確認後に同期実行させる (背景ジョブのサブシェル化を外す、または `wait` を入れる)
2. `grep -q 'shelly-proot'` ガードを `grep -q '/\*shelly-proot\*/'` にして確実にマーカー文字列にマッチさせる
3. 手動パッチで動作確認後、HomeInitializer 側で .bashrc 再生成タイミングも要検証 (BASHRC_VERSION bump しないと更新されない)
**現状**: `claude` (PASS) と `gemini` で代替可能なので **出荷ブロッカーではない**。v0.1.1 で対応。ただしユーザーが強く希望しているため本日中に解決試行継続。
**優先度**: P1 (ユーザー希望により実質 P0 扱い)

---

(bug #91 は P0 セクションに移動済み)

---

| # | タイトル | Issue / Status | 見積 |
|---|---|---|---|
| 1 | llama.cpp UI: pre-installed model 検出 + active server model 表示 | [#10](https://github.com/RYOITABASHI/Shelly/issues/10) | 60–90 分 |
| 2 | Modal: 可視 BACK アフォーダンス追加 (MCP / llama / SSH) | [#11](https://github.com/RYOITABASHI/Shelly/issues/11) | 30–45 分 |
| 3 | Enter key 2 連打問題の実機検証 (primeImeBuffer 削除後) | [#12](https://github.com/RYOITABASHI/Shelly/issues/12) | 15 分 (検証のみ) |
| 4 | Typeless 音声入力の検証 (IME 全面改修後) | [#13](https://github.com/RYOITABASHI/Shelly/issues/13) | 15 分 (検証のみ) |
| 5 | 端末 CJK フォント統合 — Misaki / Cica + GL atlas 更新 | [#14](https://github.com/RYOITABASHI/Shelly/issues/14) | 3–4 時間 |
| 7 | 音声 / immortal / AlarmManager の実機スモークテスト | [#16](https://github.com/RYOITABASHI/Shelly/issues/16) | 80 分 |
| ✅ 27 | ペースト + Enter でコマンドが実行されない | **Wave B 修正済** | 済 |
| ✅ 28 | UI 全面の Silkscreen 大文字問題 | **Wave A 修正済** | 済 |
| ✅ 29 | 2 回目以降の Add Pane が効かない | **前セッション修正済 (409b4642)** 実機検証待ち | 済 |
| ✅ 30 | Splitter (ペイン幅) のドラッグが効かない | **前セッション修正済 (409b4642)** 実機検証待ち | 済 |
| ✅ 36 | PORTS が listener を検知しない | **Wave B: JNI 直読に切替** | 済 |
| ✅ 54 | Font picker が Silkscreen 以外反映されない | **Wave A: SettingsDropdown で applyThemePreset 配線** | 済 |
| ✅ 55 | Theme 切替で色が残留する | **Wave A: ChatBubble markdownStyles トークン化** | 済 |
| ✅ 56 | ペインコンテンツがペインサイズに最適化されない | **Wave E: fontSize 段階縮小 (Case 1)** + Case 2 (cols/reflow) 実装中 | 実装中 |
| ✅ 57 | Groq 応答が ActionBlock 化されない | **Wave A: provider 非依存分岐 + markdownStyles 修正** | 済 |
| ✅ 58 | ペースト先頭 `:` 混入 | **Wave B 修正済** | 済 |
| ✅ 59 | @agent コマンドがインターセプトされない | **Wave C 波及 (#60 解決で自動修復)** | 済 |
| ✅ 63 | vim から脱出できない | **Wave C 修正済** | 済 |
| ✅ 65 | Immortal Sessions (tmux 復元) | **Wave D: Case C transcript replay** / Case B 完全版は実装中 | Case C 済 |
| ✅ 67 | マイク占有 / 権限 revoke 再起動 | **Wave A: releaseRecorder を 3 箇所で await** | 済 |

すべて GitHub Issues に登録済み (milestone: v0.1.1)。各項目の詳細 (実装ヒント、検証手順、影響範囲) は Issue 本文を参照。このセクションは要約インデックスのみ。

---

### bug #100 — auto-savepoint が Author identity unknown で毎回失敗する

**発見**: 2026-04-17 実機 logcat 解析中 (bug #97 follow-up 調査の副産物)
**症状**: logcat に 3 秒ごとに以下のスタックが繰り返される:
```
E TerminalEmulator: execCommand FAILED: exit=128 stderr=Author identity unknown
E TerminalEmulator:
E TerminalEmulator: *** Please tell me who you are.
E TerminalEmulator:
E TerminalEmulator: Run
E TerminalEmulator:
E TerminalEmulator:   git config --global user.email "you@example.com"
E TerminalEmulator:   git config --global user.name "Your Name"
E TerminalEmulator:
E TerminalEmulator: to set your account's default identity.
E TerminalEmulator: Omit --global to set the identity only in this repository.
E TerminalEmulator:
E TerminalEmulator: fatal: unable to auto-detect email address (got 'u0_a888@localhost.(none)')
E TerminalEmulator:  cmd=git -C '/data/user/0/dev.shelly.terminal/files/home' commit -m "Auto: Created 70
```
**原因**: auto-savepoint 機能 (lib/savepoint-store.ts → git auto commit) が git user.email / user.name を要求する。Shelly は初回起動時に global config を設定していないので、commit が exit=128 で fail する。
**影響**: savepoint が一度も作られないため 💾 インジケータが常に未発火。機能としての価値ゼロ。logcat も常にノイズが出続けるのでデバッグ効率が下がる。
**修正方針** (コスト順):
1. **HomeInitializer の .bashrc 生成時に `git config --global user.email` / `user.name` をデフォルト値で 1 回だけ書き込む** (例: `shelly@localhost` / `Shelly User`)。ユーザーが上書きすれば個人設定が優先。実装 5 分。**採用推奨**。
2. auto-savepoint の git commit に `-c user.email=... -c user.name=...` を inline 注入。JS 側の変更のみで済むが、設定を 2 箇所に持つことになる。
3. auto-savepoint を一旦無効化してユーザーが config 設定後に手動で有効化。UX 劣化。
**優先度**: P1 (v0.1.0 出荷前に対応推奨、5 分作業で直る)
**関連コード**:
- `lib/savepoint-store.ts` (auto commit 呼び出し元)
- `modules/terminal-emulator/android/src/main/java/expo/modules/terminalemulator/HomeInitializer.kt` (.bashrc 生成箇所)

---

### bug #99 — PORTS が Android 10+ で listener を検知しない (SELinux 再発)

**発見**: 2026-04-17 サイドバー機能検証中、ユーザー実機 (Galaxy Z Fold6 / Android 16)
**症状**: 自前のプロセスが listen しているポート (例: `node -e ... listen(3000)`) が PORTS セクションに全く出ない。
**原因**: Android 10+ の SELinux ポリシーが `/proc/net/tcp{,6}` と `/proc/self/net/tcp{,6}` の両方をアプリから読めないようブロックしている。bug #36 で導入した JNI 直読 (fopen in-process) も blocked:
```
coreutils: /proc/net/tcp6: Permission denied
coreutils: /proc/self/net/tcp6: Permission denied
```
**bug #36 との関係**: #36 は「bash 経由で cat すると exit=1 になる」問題の回避策として JNI 直読に切り替えたが、どちらも SELinux の最終段階で同じ `EACCES` を返すだけで、問題の根っこは解決していなかった。Android 10+ では app_data_file コンテキストからの procfs 読みはそもそも許可されない。
**修正方針候補**:
1. **NETLINK_SOCK_DIAG JNI 実装** (50-100 LoC の C): `socket(AF_NETLINK, SOCK_DGRAM, NETLINK_SOCK_DIAG)` → `inet_diag_req_v2` で listen socket を query。Android の SELinux が Netlink SOCK_DIAG を許可しているか要確認 (`untrusted_app` コンテキストでは塞がれている可能性あり)。
2. **Track own listen() calls**: アプリ自身が呼んだ `listen()` をフックして記録 (`LD_PRELOAD` 不可なので JNI ラッパー経由)。PTY 子プロセスの socket までは見えない。
3. **`ss` バイナリをバンドル + busybox ベースで実行**: 結局 Netlink 経由になるので (1) と同じ問題。
4. **機能廃止 → 別の "デバイスモニター" 機能に置換**: 例えば「アプリが動かしている background process 一覧」「最近 shelly が実行したコマンドの最新 exit code」等。
**現状の影響**: PORTS セクションは常に "No listeners" 表示。サイドバーのノイズになるだけで害は無いが機能していない。
**v0.1.0 では**: サイドバーから隠すか、"Not available on Android 10+" プレースホルダに置き換える小パッチを推奨。
**優先度**: P1 (ユーザー可視の壊れ機能。v0.1.1 で Netlink 実装 or 機能置換を決定)
**関連コード**:
- `store/ports-store.ts` (パース)
- `components/layout/Sidebar.tsx:133-151` (ポーリング)
- `modules/terminal-emulator/android/src/main/jni/shelly-exec.c:372` (`readProcNetFile` JNI)

---

### bug #102/#115 phase 1.2 — Google OAuth Custom Tabs trampoline (Codex 設計レビュー反映 2026-05-08)

**発見**: 2026-05-08 PR #37 review (Phase 1.1 WebView responsiveness)
**症状**: Phase 1 file-queue + Phase 1.1 UA spoofing で Anthropic / GitHub OAuth は WebView 内完結するが、**Google は突破できない**:
- Android WebView の `wv` token 抜きの UA を設定しても、Chromium は `X-Requested-With: dev.shelly.terminal` header をリクエストに自動付与する
- Google `accounts.google.com` はこの header を見て "embedded WebView" 検出、`disable_webview_sign_in` policy で「このブラウザは安全ではないかも」エラーページを返す
- これは UA / `navigator.userAgentData` の spoofing では消せない、Chromium 内部の固定挙動

**Codex independent review (2026-05-08) で設計方向が転換**:

元の P1.2 提案は "Shelly が `shelly://oauth/callback` を介して code を受け取り、Shelly が token exchange して `~/.gemini/credentials.json` を書く" 方向だったが、これは **根本的に間違い**。理由:
- OAuth flow の所有者は **CLI 側**: client_id / redirect_uri / state / **PKCE code_verifier** / loopback callback server / token format / credential file schema 全部 CLI が握っている
- Shelly が `shelly://` callback で code を横取りしても、**PKCE verifier を知らない**ので Google への token exchange request が通らない (RFC 7636)
- Gemini CLI の credential schema 変更に Shelly が追従し続けるのは壊れやすい

**正しい P1.2 設計 (Codex 推奨)**:

Shelly の責務は **「危険な WebView の代わりに安全な Custom Tabs で Google OAuth URL を開く」だけ**。callback / token exchange / credential write は **CLI に任せる**。

```
[Gemini CLI が OAuth URL 生成]
  ↓ (URL 内に redirect_uri=http://127.0.0.1:<port>/... が含まれる)
[CLI wrapper が file-queue に { provider: "google", authMode: "external-browser", url } を投入]
  ↓
[RN main thread が openBrowserAsync(url) / openAuthSessionAsync(url) で Custom Tabs 起動]
  ↓ (実 Chrome process なので wv token / X-Requested-With なし)
[ユーザが Custom Tabs 内で Google サインイン完了]
  ↓
[Google が http://127.0.0.1:<port>/... に redirect]
  ↓ (Custom Tabs はそのまま外部ブラウザの挙動で localhost に GET)
[CLI 自身の loopback server が code を受信 → PKCE verifier 持ってるので token exchange ✅]
  ↓
[CLI が ~/.gemini/credentials.json に書き込む]
  ↓
[Shelly は ~/.gemini/credentials.json の mtime 更新 + `gemini --version` smoke で完了検出]
```

**A-G 各項目の Codex 判定**:

| 項目 | Codex 判定 | 備考 |
|---|---|---|
| A. `openAuthSessionAsync` が Knox 下で動くか | ✅ 動くはず (要実機 probe) | RN main thread からの Activity API 起動なので AMS 経由しない。`bindCustomTabsService` warmup 失敗の可能性はあるが致命傷ではなく external browser fallback になる |
| B. redirect URI scheme | ✅ **`http://127.0.0.1:<port>/...` 一択** | RFC 8252 準拠、CLI が既に loopback server を立てる前提なので最自然。`shelly://` は PKCE 必須 + scheme hijack リスク + Google client 登録要 |
| C. Custom Tabs 利用不可 fallback | ⚠️ **WebView fallback は NG** | Google が WebView を明示的に block する (Help: WebView OAuth remediation)。fallback chain: Custom Tabs → external browser → device-code → credential transplant |
| D. UX 経路 | ✅ session id で pending OAuth 管理、完了後はターミナルへ | OAuth ブラウザは BrowserPane と分離 (事故防止) |
| E. 複数同時 OAuth | ✅ **直列化必須** | Custom Tabs は activity stack 頂点専有、同時複数は混乱 |
| F. キャンセル検出 | ⚠️ browser result だけに依存しない | `~/.gemini/credentials.json` mtime + `gemini --version` smoke で完了判定 |
| G. Phase 1 経路との共存 | ✅ file-queue message に `provider` / `authMode` 明示 field を持たせる | URL pattern matching は誤爆リスク |

**実装ステップ (Phase 1.2)**:

1. CLI wrapper (`shelly-gemini-auth.js` 新規 or 既存 wrapper を拡張) が Gemini CLI の OAuth URL 出力を検知 — Google domain (`accounts.google.com`) を判定
2. file-queue に `{ type: "open-url", provider: "google", authMode: "external-browser", url }` を append
3. `app/_layout.tsx` の drainQueue が provider/authMode を見て分岐:
   - `authMode: "external-browser"` → `WebBrowser.openBrowserAsync(url)` (Custom Tabs)
   - 既存の `authMode: "in-app"` (Anthropic / GitHub) → 従来通り BrowserPane
4. CLI が loopback で callback 受けて token exchange + credential write
5. Shelly 側 polling で `~/.gemini/credentials.json` mtime 更新 + `gemini --version` smoke で完了通知

**絶対やってはいけない (Codex 警告)**:
- ❌ Shelly が token exchange する設計 (PKCE verifier を知らない)
- ❌ `shelly://oauth/callback` を Gemini CLI 既存 flow に混ぜる
- ❌ Google OAuth が来たら WebView fallback (Google が明示 block)
- ❌ SecureStore に Gemini credential を保存 (CLI が読めない)

**代替案 (Codex 言及、要 probe)**:
- **device-code flow**: Gemini CLI / Google OAuth client が device-code grant を許すなら最強 (callback 問題が消える)。要 probe
- **Google Sign-In SDK**: Shelly app として Google 認証する正攻法。だが Gemini CLI credential への変換が別問題
- **Trusted Web Activity**: 過剰

**現状の影響**: Gemini OAuth は Google 経由なので Phase 1 で完結しない (credential transplant 必須のまま)。Claude OAuth は Anthropic 自前 → Phase 1 で完結 ✅

**優先度**: P1 (Gemini ユーザーの体験向上、Phase 1.2 の主要項目)
**見積**: 4-6 時間 (file-queue message schema 拡張 + RN drainQueue 分岐 + CLI wrapper + 完了検出 polling + 実機 probe)
**前提タスク**: なし — PR #41/42/43 merge 後すぐ着手可能
**関連**: PR #37 description "Out of scope (Phase 1.2 candidates)"、Codex 2026-05-08 review

### bug #136 — Multiple Browser Panes both navigate on every openUrl

**発見**: 2026-05-08 Phase 1.1 PR #37 agent review
**症状**: ユーザが split layout で Browser Pane 2 つ開いた状態で `openUrl(url)` が発火すると、両方の pane が同じ URL に navigate する。`openSignal` が global なため、両 instance の useEffect が反応する。
**現状の影響**: 単一 Browser Pane が一般的なため immediate な UX 障害ではないが、split-browser 使用が増えると surprising
**修正方針**:
- `openSignal` に `targetPaneId?` field を追加して focused pane だけが consume する
- もしくは focused-pane-only 反応を BrowserPane の useEffect 側で gate
**優先度**: P1 (split layout 使用が主流になる前に)
**見積**: 1-2 時間
**関連コード**: `store/browser-store.ts:67`、`components/panes/BrowserPane.tsx` openSignal handler

### bug #137 — DRY ensureBrowserPane helper

**発見**: 2026-05-08 PR #37 agent review
**症状**: `app/_layout.tsx` の `drainQueue` と `handleDeepLink` で同じ pattern (slots.some → addPane なら) が duplicated
**修正**: `lib/browser-pane-helpers.ts` (or similar) に `ensureBrowserPane()` を抽出
**優先度**: P2 (cosmetic、duplicated は 5 行 × 2)
**見積**: 15 分

### bug #138 — `androidLayerType="hardware"` × YouTube fullscreen smoke test

**発見**: 2026-05-08 PR #37 agent non-blocker
**症状**: Phase 1.1 で `androidLayerType="hardware"` を有効化したが、既存の CSS-fake fullscreen path (`FULLSCREEN_BRIDGE_JS` の z-index: 2147483647) と組み合わせたときの挙動が未検証。Hardware layer が absolute-positioned で extreme z-index の要素を clip する known issue があるため、YouTube pane-contained fullscreen で video がはみ出る or 黒帯になる可能性
**検証方法**: Phase 1.1 install 後に YouTube → 任意の video → fullscreen tap → video が pane 矩形内に正しく fill されるか確認
**未確認なら revert**: `androidLayerType="hardware"` を外して software fallback に戻す (CSS reflow speed は若干落ちるが OAuth flow には影響なし)
**優先度**: P1 (regression 可能性)
**見積**: 5 分の実機確認 + 必要なら revert で 5 分

---

### bug #139 — Bun.* polyfill 強化 + 専用 preload ファイル化 (Codex review 2026-05-08)

**発見**: 2026-05-08 PR #40 (Bun.* polyfill 拡張) を Codex に independent review してもらった結果

**現状**: PR #40 で `Bun.which / semver / YAML / gc / generateHeapSnapshot` を `~/.bashrc` heredoc 経由で polyfill。Claude Code 2.1.133 の `Bun.which is not a function` 即死は止まる。

**Codex の指摘 (改善余地、すぐ着手可)**:
1. `Bun.which(cmd, { PATH, cwd })` の **第 2 引数未対応** — Bun が API 仕様で受ける形式と不整合。`/` 含むパスは PATH 探索ではなく cwd-relative resolve すべき
2. `Bun.semver.satisfies` が **invalid version/range で `false` を返さない** — Bun docs では明確に false 期待
3. `Bun.YAML.parse` が `js-yaml.load` のみで **multi-document YAML を取りこぼす** — `loadAll` で 1 件なら単体 / 複数なら配列 にすべき。invalid YAML 時に **`SyntaxError` で wrap** して Bun 互換性向上
4. **低リスクで足すべき API**: `Bun.env`, `Bun.argv`, `Bun.main`, `Bun.inspect`, `Bun.sleep`, `Bun.sleepSync`, `Bun.version` (但し fake と分かる値: `'0.0.0-shelly-node-shim'`)
5. **危険 API は明示 throw stub** にする (silent no-op より安全): `Bun.spawn`, `Bun.spawnSync`, `Bun.serve`, `Bun.$` を呼ばれた瞬間 `Error('[shelly] Bun.${name} is not supported in the Node fallback runtime')` を throw

**絶対やってはいけない**:
- **`process.versions.bun` を生やす** → Claude が「Bun 上で動いている」と判断して Bun 専用最適化パスに入り、Node では破綻する
- **Bun.spawn の half-impl** — Bun は ReadableStream / FileSink / exited Promise / PTY など Node `child_process` と意味論が大きく違う。半端実装は逆に壊す

**中期アーキ変更 (P1〜P2 境界)**:
- ~~heredoc-in-bashrc~~ → 専用 `~/.shelly-claude-node-preload.js` ファイルへ寄せる
- `NODE_OPTIONS=--require=...` を **Claude wrapper 内のみ** で注入 (全 Node プロセスに撒かない)
- runtime updater の smoke test を `claude --version` から `claude --print "Say OK"` に強化 (実際に Bun.* path を踏むので polyfill 不足の早期発見)

**修正方針** (PR #44 想定):
1. `HomeInitializer.kt` と `shelly-runtime-update.js` 双方の polyfill heredoc を同期更新
2. Bun.which 第 2 引数 + path-with-slash の cwd-resolve
3. Bun.semver.satisfies の try/catch → false
4. Bun.YAML を loadAll + SyntaxError wrap
5. 低リスク API 6 個追加
6. 危険 API 4 個に explicit throw stub
7. BASHRC_VERSION bump (82 → 83)
8. `__shelly_bg_cli_update` の smoke test を `--print "Say OK"` 化

**優先度**: P1 (v5.2.x の reliability 改善、現状動いてはいる)
**見積**: 1-2 時間 (実装 30 分、polyfill 実装の test、build cycle)
**ブロッカー**: なし — PR #41 (BASHRC 81→82) merge 後すぐ着手可

---

## P2 — 2 リリース先 (v0.2.0 milestone)

### GitHub Issues 登録済み

| # | タイトル | Issue | Status |
|---|---|---|---|
| 6 | **Cloud Config Sync** — 暗号化 GitHub バックアップ + ウィザード UX | [#15](https://github.com/RYOITABASHI/Shelly/issues/15) | 未着手 |
| 8 | 日本語 i18n の完成 — ハードコード英語を `t()` でラップ | [#17](https://github.com/RYOITABASHI/Shelly/issues/17) | Wave E で再 mount hack, 完全移行は実装中 |
| ✅ 51 | Theme presets (silkscreen/pixel/mono) が Settings に無い | — | **Wave E 修正済** |
| ✅ 52 | Preview pane パス全部大文字 | — | **Wave E: FilesTab の font を JetBrainsMono に** |
| ✅ 53 | Preview pane FILES タブが空 | — | **Wave E: find→ls -la parse に書き換え** |
| ✅ 60 | Command Blocks 視覚装飾なし | — | **Wave C: onOutputDelta 配線復活 (#59 も波及解決)** |
| ✅ 61 | CRT 全開で色ムラ | — | **Wave E: VIGNETTE_OPACITY_MAX 0.35→0.22** |
| ✅ 62 | i18n 切替が UI に反映されない | — | **Wave E: Stack key 再 mount (応急) + 完全移行実装中** |
| ✅ 64 | force-stop 後に Pane ヘッダー消失 | — | **Wave E: use-multi-pane に _hasHydrated フラグ** |
| ✅ 66 | Savepoint 自動発火しない (💾 出ない) | — | **Wave E: app/_layout.tsx に bridge 追加 + ShellLayout に SaveBadge mount** |

### まだ Issue 化していない P2 項目 (必要になったら登録)

#### bug #120 follow-up — CLI auto-update 再有効化は hermetic updater 化後
- **背景**: `SHELLY_AUTO_UPDATE_CLIS=0` は v101 の regression fix。background updater や Bun native route のログが foreground Claude/Gemini TUI PTY に混入し、bare launcher の体験を壊していた。
- **現状判断**: v120 では Claude trust seed と doctor visibility を優先し、auto-update の自動起動は戻さない。手動更新/doctor 可視化で運用し、更新プロセスの stdout/stderr 隔離、timeout、promotion 判定、foreground TUI からの完全分離を設計してから再有効化する。
- **優先度**: P2

#### bug #102/#115 follow-up — Gemini OAuth Custom Tabs Phase 1.2 実機 probe
- **背景**: 2026-05-13 時点の主 blocker は Claude `/login` 後の trust/onboarding crash。Gemini は Google OAuth の WebView 制約が残るため、既存 Phase 1.2 設計どおり Custom Tabs / external browser loopback を probe する。
- **現状判断**: v120 の範囲からは外し、Claude 実機検証後に P1 として着手判断。credential transplant は暫定回避として維持。
- **優先度**: P1

#### bug #142 — Tier-2/3 APK 軽量化リトライ (Codex セッションで)
- 2026-04-27 v5.1.1 candidate (#755, sha `a9172e91`) で実機検証 → **キーボードが立ち上がらない regression** を Z Fold6 で観測。Nacre IME がデフォルト IME 設定下で IME framework は `mInputShown=true mImeWindowVis=3` を返すが描画されず。Tier-1 (#753 / v5.1.0) ではこの問題は出ていない。
- 容疑筆頭: Tier-2 strip sweep (`dec73b30`) の `--strip-unneeded --remove-section=.note.gnu.build-id --remove-section=.comment` が `libcxx_shared.so` / `libterminal-view` 系の何かを壊した可能性、もしくは `libproot.so` / `libtalloc.so` 削除の副作用 (LibExtractor が呼んでないことは確認済み)。Tier-3 (`a9172e91`) は workflow のみ変更で runtime コード未変更なので容疑からは外れるが、両者の組合せで初めて出る可能性も残る。
- **Why not now**: keyboard が出ないと UI が成立しない。Codex に渡してじっくり原因切り分け。サイズ削減の現実的な天井 (8.5G→7.3G で-1.2G、HOME の半分以上は user state) も判明したので、Tier-2/3 を完全には積まずに Tier-2 のみ無害化したリビルド方針も検討対象。
- **次セッションでの調査ポイント**:
  1. Tier-2 だけ #754 (`dec73b30`) を install してキーボード現象を再現するか? → Tier-2 単独の責任切り分け
  2. dlopen エラーは logcat に出てないが、`libcxx_shared.so` / `libreact*.so` が `--remove-section=.note.gnu.build-id` で破損していないか `readelf -S` で section list 比較
  3. TerminalView の `onCreateInputConnection` がランタイムで何を返してるか (RN bridge 側のデバッグログ)
  4. `libproot.so` / `libtalloc.so` 削除が `terminal-emulator` モジュールの何かを暗黙参照していないか (`grep -r "proot\|talloc"` で確認、最初の audit では LibExtractor.kt のコメント以外 hit 無し)
- **状態**: v5.1.0 (#753) にロールバック済み。ブランチ `claude/stoic-hugle-569bef` に Tier-2 (`dec73b30`) と Tier-3 (`a9172e91`) コミット保留中。リバート不要 (main にマージしてないので release には影響しない)。
- **関連 commit**: `dec73b30` (Tier-2), `a9172e91` (Tier-3), `e62df519` (docs)

#### llama.cpp UI: 初回起動時の自動 Recommended セットアップ
- Recommended モデルが未インストールなら起動時にサジェストポップアップ → 確認 → ダウンロード
- **Why not now**: ディスク容量 / バッテリー / 帯域を勝手に消費するリスク、明示同意の設計を固めてから
- **Issue 登録条件**: Issue #10 (llama detect) 完了後にセットで検討

#### Cloud storage 統合 (Google Drive / Dropbox / OneDrive)
- **現状**: v0.1.0 で **明示的に descope 済** (Sidebar から CLOUD セクション削除、Status 表で 🚫 out-of-scope、`rclone` に委譲)
- **Why deferred permanently**: ターミナルアプリの主軸から外れる、OAuth 管理コストが高い、`rclone` が 40+ backend をカバー済
- **再考の条件**: ユーザーから具体的なユースケース報告が 3 件以上あった場合のみ Issue 化

#### RTL (Arabic / Hebrew) サポート
- **現状**: ゼロ、`I18nManager.forceRTL()` 未使用
- **Why not now**: 実ユーザー需要が発生してから Issue 化

#### アクセシビリティ完成 (スクリーンリーダー対応の全面展開)
- **現状**: v0.1.0 で CommandPalette / SettingsDropdown / Sidebar の主要 Pressable に label 追加済み
- **不足**: FileTree / TerminalPane / AIPane / BrowserPane 等の他コンポーネント
- **Why not now**: 視覚 UI の変動が落ち着いてから一気にやる方が効率的
- **Issue 登録条件**: Issue #17 (i18n) 完了と同時期に Issue 化

#### ChatScreen.tsx (1410 LOC) / use-ai-dispatch.ts (1363 LOC) のリファクタ
- **現状**: アーキテクチャレビュー agent から "major refactor candidate" と指摘済み
- **Why not now**: 機能変更を伴わない refactor は shipping velocity を下げる
- **Issue 登録条件**: v0.2.0 の大型作業を開始するタイミング

#### Zustand store 統合 (git-status-store + ports-store → sidebar-data-store)
- **現状**: 20 個の store に分割されており過剰
- **Why not now**: 動いているものを触るコストが高い、v0.2.0 refactor とまとめる

#### テスト infra 追加 (jest / detox)
- **現状**: ゼロ、`package.json` に `"check": "tsc --noEmit"` のみ
- **Why not now**: 解を追加するより仕様を先に固める段階
- **最低限**: `terminal-store` の unit test 1 本 + `@shelly exec` の e2e test 1 本から始める

#### AlarmManager 再入ロック
- **現状**: `useAgentStore.agents: Agent[]` は mutable array、再入防止ロックなし
- **リスク**: 前回実行の終了前に次のアラームが発火すると 2 重実行の可能性
- **Why not now**: 実ユーザー報告がまだ無い

#### 起動時 JNI 診断チェック (linker64 silent failure 対策)
- **現状**: `TerminalEmulatorModule.kt` に `testExecve()` はあるが、ユーザー手動呼び出しのみ
- **実装案**: `MainApplication.kt` 起動時に `execCommand("echo ok", 3000)` を 1 回走らせ、失敗ならダイアログ
- **Why not now**: v0.1.0 で実機動作確認済なら事実上発動しない

#### shelly-exec.c の 4 MiB 出力キャップ改善
- **現状**: `MAX_OUTPUT = 4 MiB` で切り捨て、タイムアウト時の waitpid ブロッキングリスク
- **Why not now**: llama モデル DL は `curl -o FILE` を使うのでキャップには当たらない

#### execCommand タイムアウトの上限キャップ + `__SHELLY_TIMEOUT__` マーカー
- **Why not now**: 小さい UX 改善、重要度低

#### bug #34 — `watch` コマンドが `/bin/date` を決め打ちで呼ぶ
- **症状**: Plan B 環境で `watch -n1 date` が `error: unable to open file "/bin/date"` を出す。ヘッダーは更新されるがサブコマンド実行が壊れる
- **原因仮説**: 同梱 `watch` バイナリ (出自不明、`LibExtractor.LIBS` に明示エントリ無し → おそらく別バンドル or 別ツール由来) が `/bin/sh -c` / `/bin/date` を hard-code。Plan B の rootfs には `/bin/*` が存在しない
- **対応 (v0.1.0)**: Known issue として README.md (Known Limitations) に明記済。ワークアラウンド: `while true; do clear; <cmd>; sleep 1; done`
- **本修正候補**: (a) `/data/.../termux-libs/bin/` に shim スクリプトを置いて PATH 先頭に追加 (b) procps-ng watch を $PREFIX 対応で再ビルドして jniLibs 同梱 (c) toybox watch applet (同じく hard-code 問題あるので要 patch)
- **Why not now**: shim 方式は簡単だが Android 10+ の shebang 実行制限 (SELinux) にかかる可能性あり、LD_PRELOAD exec wrapper 経由の挙動検証が必要。v0.1.1 以降
- **Issue 登録条件**: 実ユーザーから複数報告が来たら GitHub Issue 化

#### bug #35 — `busybox` コマンド未同梱
- **症状**: `busybox httpd ...` / `busybox nc ...` 等が `libbash.so: busybox: command not found`
- **現状**: `LibExtractor.LIBS` に busybox エントリなし、`jniLibs/arm64-v8a/` にも `libbusybox.so` 無し → 完全未同梱が確定
- **対応 (v0.1.0)**: Known issue として README.md に明記済。代替: 同梱済の `curl`, `nc`, `python3 -m http.server` 等を使う / Termux 併用 / PR 歓迎
- **本修正候補**: busybox-static (arm64-v8a, ~1 MiB) を `jniLibs/arm64-v8a/libbusybox.so` として同梱し `LibExtractor.LIBS` に `"busybox"` エントリ追加。applet シンボリックリンクは初回起動時に `LibExtractor` で展開
- **Why not now**: ターミナルの主要ユースケース (AI CLI + git + node + python) には不要。バイナリ追加は APK サイズ増 (+1-2 MiB × ABI) とビルド時間の問題
- **Issue 登録条件**: busybox 依存ワークフローの具体的要望が 3 件以上

---

## P3 — 長期ロードマップ / 検討中

### 📦 OSS integration roadmap — Shelly に載せる候補 10 本 (2026-04-20 調査)

**ソース**: 2026-04-20 並列エージェント 2 本で 20 候補を洗い出し、重複排除 + ROI 評価で 10 本に絞ったもの。詳細レポートは本セッションの history 参照。

**方針**: v0.1.0 RC は現状機能で出す。以下はリリース後の運用フィードバックを見てから順次投入。

---

#### 🥇 Tier S — 即採用レベル (v0.1.1 候補)

| # | OSS | License | Size | 配置 | 理由 |
|---|---|---|---|---|---|
| 1 | [**lazygit**](https://github.com/jesseduffield/lazygit) | MIT | 15MB Go | Terminal pane | 親指で git 操作完結、auto-savepoint 直結 |
| 2 | [**atuin**](https://github.com/atuinsh/atuin) | MIT | 15MB Rust | Command Palette backend + sidebar | シェル履歴を SQLite で全文検索、↑連打の苦行解消 |
| 3 | [**fzf**](https://github.com/junegunn/fzf) | MIT | 3MB Go | Command Palette 裏 + Ctrl-R/Ctrl-T | fuzzy 検索の定番、atuin のフロントにも |
| 4 | [**delta**](https://github.com/dandavison/delta) | MIT | 6MB Rust | git pager + DiffViewerModal | diff を syntax highlight + side-by-side |

**推奨採用順** (v0.1.1): fzf → atuin → lazygit → delta。fzf と atuin は相互強化、lazygit は auto-savepoint と自然に統合、delta は diff viewer の裏で効く。

#### 🥈 Tier A — 差別化 (v0.2.0 候補)

| # | OSS | License | Size | 配置 | 理由 |
|---|---|---|---|---|---|
| 5 | [**chafa + libsixel**](https://github.com/hpjansson/chafa) | LGPL-3.0 / MIT | medium | GLTerminalView 拡張 | **Terminal pane に画像インライン描画**。Termux にできない絵作り ★スクショ映え No.1 |
| 6 | [**whisper.cpp (grammar-constrained)**](https://github.com/ggml-org/whisper.cpp) | MIT | 31MB (tiny.en-q5_1) | キーボード行マイクボタン | 「ホールド → 音声コマンド → 正しい shell 入力」。grammar constraint で誤爆防止 ★**差別化 No.1** |
| 7 | [**glow**](https://github.com/charmbracelet/glow) | MIT | 12MB Go | Markdown pane のターミナル版 | Markdown を TUI 描画、README / docs を terminal から即プレビュー |

#### 🥉 Tier B — 後回しでも良いが効く (v0.3.0+)

| # | OSS | License | Size | 配置 | 理由 |
|---|---|---|---|---|---|
| 8 | [**age / rage**](https://github.com/FiloSottile/age) | BSD-3 / MIT-Apache | 5MB Go/Rust | Settings → Secrets vault | `.env` / transplant credentials を暗号化、Biometric Prompt 連携 |
| 9 | [**dedoc**](https://github.com/toiletbril/dedoc) | MIT | Rust | 新 Docs pane type | DevDocs を terminal で読む、Fold 展開時に右 pane で off-line リファレンス |
| 10 | [**Mosh**](https://github.com/mobile-shell/mosh) | GPL-3.0 | Termux レシピあり | Terminal pane + sidebar hosts | UDP ベースで IP 変更に強い、「閉じて電車で開いても SSH 生きてる」 |

---

#### 🎯 「これだけは載せろ」の 2 本 (Shelly のアイデンティティ形成)

1. **chafa (sixel)** — terminal に画像が出る Android アプリ、Twitter で話題になる
2. **whisper.cpp grammar 音声** — ホールド & 話して CLI 操作、誰もやってない

この 2 本を v0.2.0 で出せれば、Shelly は「Termux の延長」ではなく「**新しいプラットフォーム**」として立つ。

---

#### 外した候補 (理由付き)

- **gitui**: lazygit と重複、UX 上は lazygit が優位
- **zoxide**: atuin に食われる (atuin が cwd context 持つ)
- **gitleaks**: 必要になってから。先に auto-savepoint が成熟してから pre-commit hook 拡張
- **harlequin**: SQLite pane は魅力的だが Python 依存 + Textual + pyarrow が重く v0.2 以降
- **zellij**: tmux と衝突、選択肢過剰
- **blessed-contrib**: Node で可能なので「shelly top」用の小物として軽く、フル機能不要
- **taskwarrior**: 既存の AI 管理と被る、優先度低
- **bandit-wargame**: Chelly (別プロジェクト) 側の教育向け機能として分離が筋
- **Iroh CRDT**: 魅力的だが複雑、まず immortal sessions (bug #65) を片付けてから

---

#### 採用フェーズ全体像

- **v0.1.0**: 現状機能で出荷 (OSS 追加なし)
- **v0.1.1**: Tier S (fzf / atuin / lazygit / delta) — ROI 高、単独で効く
- **v0.2.0**: Tier A (chafa / whisper 音声 / glow) — 差別化、APK サイズ +50-100MB 覚悟
- **v0.3.0+**: Tier B (age / dedoc / Mosh) — 成熟ユーザー向け
- **除外**: 上記 9 件は候補復活時に再評価

**優先度**: P3 (ロードマップ)。実装タスクは各 Tier のリリース milestone に合わせて個別 issue 化。

---

### 🟢 bug #117 — claude-code 2.1.113+ (Bun SEA) を Android bionic で動かす (Path C-bis で end-to-end 成立 2026-04-21)

**背景**: Anthropic が 2.1.113 で `cli.js` 純 JS → Bun SEA (Single Executable Application) バイナリに切り替え。Top-level `bin/claude.exe` は 500-byte の shell stub、実本体は `optionalDependencies` 経由で `@anthropic-ai/claude-code-linux-arm64-musl` (220 MB, ET_EXEC aarch64 musl) or glibc 版が配布される。2.1.112 pin が現状の回避策だが、以下の問題:
- Shelly ユーザーが `npm i -g @anthropic-ai/claude-code@latest` を踏むたび死ぬ (2026-04-21 実際に発生)
- 新機能 (プロバイダ追加 / bug fix / セキュリティ) が取り込めない

**検証済ルート (✅ 起動成功)**:

#### Path C — musl ld-musl 経由で 2.1.116 起動 (2026-04-21 実機確認)

実施コマンド (Termux, uid=u0_a488, bionic 環境):
```bash
# 1. claude-code 2.1.116 (musl variant) 取得
npm pack @anthropic-ai/claude-code-linux-arm64-musl@2.1.116
tar xzf anthropic-ai-claude-code-linux-arm64-musl-2.1.116.tgz

# 2. Alpine musl libc 取得 (ld-musl-aarch64.so.1 が標準 loader として使える)
curl -sL https://dl-cdn.alpinelinux.org/alpine/v3.19/main/aarch64/musl-1.2.4_git20230717-r6.apk | tar xz

# 3. Termux 特有の LD_PRELOAD を避けて ld-musl loader 経由で起動
env -i HOME=$HOME PATH=$PATH ./lib/ld-musl-aarch64.so.1 ./package/claude --version
# → 2.1.116 (Claude Code)
```

`--help` も完全に動作。musl ld は ET_DYN として bionic linker で起動可能、かつ自身が第二段 loader として ET_EXEC の claude を mmap できる (fixed address を回避して relocatable mode でロードする)。bionic linker の `unexpected e_type: 2` 拒否を迂回。

**条件**:
- **Alpine musl libc bundle (415 KB apk, 展開後 ld-musl-aarch64.so.1 = 723 KB)** を APK に同梱
- `env -i` で `libtermux-exec-ld-preload.so` をクリア必要 (Termux 環境の relocation 不整合回避)。**Shelly 環境では `libexec_wrapper.so` を使うため同問題は起きない見込み** (要実機確認)
- **ET_EXEC + 起動時 relocation** なので、Shelly の既存 `_run linker64 $bin` 経路とは別の wrapper が必要 — `_run_musl $bin` 的な関数を `.bashrc` に追加する形

**Path C 実装計画 (v0.1.1 候補)**:
1. CI ワークフローで `@anthropic-ai/claude-code-linux-arm64-musl@latest` + `musl-*-aarch64.apk` を取得
2. `libclaude_musl.so` (claude binary) + `libld_musl.so` (ld-musl-aarch64.so.1) の 2 ファイルを `jniLibs/arm64-v8a/` に配置
3. LibExtractor で `termux-libs/claude_musl` + `termux-libs/ld_musl` に展開 (lib prefix / .so suffix 剥がす既存仕組み流用)
4. `.bashrc` の `claude()` 関数を 2 経路 fallback に変更:
   - Tier A (新 Bun SEA 版): `env -i HOME=$HOME PATH=$PATH $libDir/ld_musl $libDir/claude_musl "$@"`
   - Tier B (既存 2.1.112 node cli.js 版): `_run $libDir/node "$__cli_dir/@anthropic-ai/claude-code/cli.js" "$@"`
5. BASHRC_VERSION bump

**APK サイズ影響**: +220 MB (claude musl binary) + 1 MB (ld-musl) = **約 +221 MB**。現在 596 MB → 817 MB に膨張。codex_tui (154 MB) 込みで **1 GB に近づく**。OTA / initial download UX に悪影響の可能性、**optional download UI** 検討必要。

#### 他候補の判定 (調査完了 2026-04-21)

| Path | 結論 | 根拠 |
|---|---|---|
| **A. patchelf flip ET_EXEC → ET_DYN** | ❌ Blocked | mainline patchelf に `--set-type` なし。[#50270](https://github.com/anthropics/claude-code/issues/50270) で "patchelf でも PHDR エラー" と報告済。Bun SEA は JSC JIT が canonical layout 前提なので hex edit でも壊れる |
| **B. userland stub loader** | ⏸️ 不要 | 2-4 weeks 工数だが Path C で解決するので保留。[tribixbite/bun-on-termux](https://github.com/tribixbite/bun-on-termux) に先行実装あり |
| **✅ C. ld-musl loader** | **動作確認済** | 上記実機検証 |
| **D. proot-less chroot** | ❌ Blocked | `chroot(2)` は CAP_SYS_CHROOT 必須、unrooted Android では不可能 |
| **E. upstream issue** | ❌ 無応答 | [#50270](https://github.com/anthropics/claude-code/issues/50270) 開発者返答なし、6-18 ヶ月待ち想定 |
| **F. opencode-termux Bun port** | ⏸️ 不要 | [guysoft/opencode-termux](https://github.com/guysoft/opencode-termux) で Bun 自体を bionic port する案、Path C で解決するので不要 |

#### 2026-04-21 後続調査: 対話モード hang の原因は DNS (musl libc の `/etc/resolv.conf` ハードコード)

`claude --print "hi"` で timeout した件を strace で追跡:

```
openat(AT_FDCWD, "/etc/hosts", O_RDONLY|...) = ...      # OK
openat(AT_FDCWD, "/etc/resolv.conf", ...) = -1 ENOENT   # ★ここで停止源
sendto(16, "\7+\1\0\0\1\0\0\0\0\0\0\3api\tanthropic\3com\0\0"..., 35,
       MSG_NOSIGNAL, {sa_family=AF_INET, sin_port=htons(53),
                     sin_addr=inet_addr("127.0.0.1")}, 16) = 35
# 127.0.0.1:53 に DNS query → 応答なし → 永久 hang
```

**根本原因**: musl libc は `/etc/resolv.conf` を**ハードコードで参照**する ([musl src/network/resolvconf.c](https://git.musl-libc.org/cgit/musl/tree/src/network/resolvconf.c))。Android では `/etc` が `/system/etc` への readonly symlink で `resolv.conf` が存在しない (bionic は `net.dns1` property で DNS を解決する別経路)。musl はファイルが無いと fallback で `127.0.0.1:53` に問い合わせるが、Android では当然 port 53 で listen してない → query が永遠に待つ。

**`--version` と `--help` が動いた理由**: DNS 解決を必要としないから。対話モード / `--print` は API call で DNS が要るので死ぬ。

**解決方針**: **LD_PRELOAD shim で `openat("/etc/resolv.conf")` を app 配下の書き換え可能パスにリダイレクト**。

```c
// resolv_shim.c (musl-gcc でビルド、Shelly APK に同梱)
#define _GNU_SOURCE
#include <fcntl.h>
#include <string.h>
#include <dlfcn.h>

int openat(int dirfd, const char *pathname, int flags, ...) {
    static int (*real_openat)(int, const char *, int, ...) = 0;
    if (!real_openat) real_openat = dlsym(RTLD_NEXT, "openat");
    if (pathname && strcmp(pathname, "/etc/resolv.conf") == 0) {
        pathname = "/data/user/0/dev.shelly.terminal/files/home/.shelly-ssl/resolv.conf";
    }
    // forward to real_openat (fflags + vararg handling)
    ...
}
```

app 側が `$HOME/.shelly-ssl/resolv.conf` に `nameserver 8.8.8.8` 等を書き出す HomeInitializer init step を追加。bionic の DNS は Wi-Fi/セル情報から `getaddrinfo` 内部で自動解決するが、musl に渡す用には明示 nameserver 必須。

**実装 3 点セット (v0.1.1)**:
1. **`libclaude.so`** = musl variant claude バイナリ (~220 MB)
2. **`libld_musl.so`** = Alpine の `ld-musl-aarch64.so.1` (~723 KB)
3. **`libresolv_shim.so`** = 上記 shim (musl-gcc でビルド、~5 KB)

`.bashrc` で:
```bash
claude() {
    LD_PRELOAD=$libDir/resolv_shim $libDir/ld_musl $libDir/claude "$@"
}
```

**自動追従 (v0.1.1)**:
- CI で毎 push 時に `npm pack @anthropic-ai/claude-code-linux-arm64-musl@latest` → 最新バイナリが APK に入る
- 追加で `.github/workflows/build-android.yml` に cron (毎日 UTC 0:00) 追加すれば **Anthropic リリースの 24 時間以内に Shelly も追従**
- Shelly のリリース頻度が CLI の頻度を決める (週 1 〜数週間)

#### 2026-04-21 追加調査: LD_PRELOAD 方式は musl では効かない (custom musl build が必要)

**試したこと**:
1. musl-dev apk (Alpine aarch64) を展開して `/usr/include` を取得
2. Termux の clang で `--target=aarch64-linux-musl -nostdinc -isystem alpine/musl-dev/usr/include` で `resolv_shim_musl.so` を build (3.6 KB、NEEDED 空)
3. `LD_PRELOAD=resolv_shim_musl.so ld-musl ./claude --version` で実行
4. strace で shim が**ロードはされている**ことは確認

**失敗した**: shim ロード後も strace に依然 `openat(AT_FDCWD, "/etc/resolv.conf", ...) = -1 ENOENT` が出る。**LD_PRELOAD の `openat()` シンボルを musl が呼んでいない**。

**根本原因**: **musl libc は自身の syscall を `__syscall_openat` (インライン asm で SYS_openat 直接発行) で実装**している ([musl src/internal/syscall_arch.h](https://git.musl-libc.org/cgit/musl/tree/arch/aarch64/syscall_arch.h))。glibc のように libc 関数 → syscall wrapper で 1 段経由しないので、**LD_PRELOAD で openat を上書きしても resolver は通過しない**。これは musl の設計思想 (static linking first) の副作用。

**唯一残る現実的解決策 (恒久対応は v0.1.1 or PC 環境での検証)**:

**Path C-bis: musl libc を Shelly 専用にカスタムビルド**
- Alpine 公式 musl source を取得
- `src/network/resolvconf.c` の hardcoded path `"/etc/resolv.conf"` を **ビルド時定数で上書き可能に patch**:
  ```c
  #ifndef MUSL_RESOLV_CONF_PATH
  #define MUSL_RESOLV_CONF_PATH "/etc/resolv.conf"
  #endif
  ```
  → `-DMUSL_RESOLV_CONF_PATH=\"/data/user/0/dev.shelly.terminal/files/home/.shelly-ssl/resolv.conf\"` で置換
- `./configure --prefix=... && make && make install` で **Shelly 専用 `libc.musl-aarch64.so.1`** を生成
- Shelly の CI で自動ビルド → jniLibs に `libld_musl_shelly.so` として同梱
- APK size +1-2 MB (musl libc は軽量)

**所要工数**: musl build 環境整備 (1-2 時間) + CI 化 (1 時間) + 実機検証 (30 分) = **3-4 時間**

**代替案 (別ルート)**:
- **Path G: `ldconfig` フック** — musl の `ldconfig` 相当で名前解決ファイルパスを注入できないか? 未調査
- **Path H: `getaddrinfo` 自体を shim で完全置き換え** — musl の getaddrinfo は libc 内部呼び出しだが、dynamic 版なら dlsym で介入可能? 未検証

#### 2026-04-21 Path C-bis 実機検証 ✅ end-to-end 成立

**実施 (Windows PC + WSL2 Ubuntu 24.04 + musl.cc cross toolchain)**:
1. `aarch64-linux-musl-cross.tgz` (104 MB, gcc 11.2.1) を musl.cc から取得
2. musl v1.2.4 source を clone (Alpine 3.19 の ld-musl とバイナリ互換)
3. `src/network/resolvconf.c` の `"/etc/resolv.conf"` リテラルを `"/data/data/com.termux/files/home/.shelly-ssl/resolv.conf"` に直接置換 (PoC は Termux HOME に焼き込み。CI build では Shelly path に差し替える)
4. `CC=aarch64-linux-musl-gcc ./configure --target=aarch64-linux-musl && make` → `lib/libc.so` (915 KB, stripped 619 KB)
5. ELF 確認: `Type: DYN (Shared object file), Machine: AArch64` ✅
6. `adb push` で `/sdcard/Download/libc.musl-aarch64.so.1` に配置
7. Termux (u0_a488, bionic 環境) の `bun-sea-test/alpine/lib/ld-musl-aarch64.so.1` を置換
8. `~/.shelly-ssl/resolv.conf` に `nameserver 8.8.8.8; nameserver 1.1.1.1` を書き込み
9. `env -i HOME=$HOME PATH=$PATH TERM=xterm-256color ./alpine/lib/ld-musl-aarch64.so.1 ./musl/package/claude --print "reply with exactly the two letters OK and nothing else"`

**結果**: `OK` が api.anthropic.com から返る (exit code 0, timeout なし) ✅

**補足知見**:
- CFLAGS 経由の `-DMUSL_RESOLV_CONF_PATH=\"...\"` は shell→make→shell の quote 剥がしで死ぬ (gcc は裸の `/data/...` をマクロ値として受け取る)。**source を直接 sed で置換する方式が確実**。
- musl.cc の pre-built toolchain (musl 1.2.4 ベース) で生成した libc.so は Alpine 3.19 の ld-musl と完全互換。PoC 段階では Alpine apk 同梱も不要 (ただし Shelly 本番 APK では他の依存回避のため自前ビルドを CI で焼く)。
- `alpine/lib/ld-musl-aarch64.so.1` と `alpine/lib/libc.musl-aarch64.so.1` は同一ファイル (symlink)。置換は ld-musl 側だけで十分。

**成果物 (PC, uncommitted)**:
- `C:\Users\ryoxr\shelly-musl-poc\libc.musl-aarch64.so.1` (633320 bytes, md5 `38b3db149db03615733ac47be7688ce2`, sha256 `97ccb63e8d7a96ef197b9dbaf16c674f300695d6fb9525c903364772003a6e9c`)
- `C:\Users\ryoxr\shelly-musl-poc\resolvconf.patched.c`
- `C:\Users\ryoxr\shelly-musl-poc\test-path-c.log`

**次のステップ (Shelly 本体への取り込み, v0.1.1 目玉機能化)**:
1. `.github/workflows/build-android.yml` に musl cross-build step を追加
   - alpine:3.19 + qemu-user-static OR musl.cc toolchain on ubuntu-latest
   - path 文字列を **Shelly path (`/data/user/0/dev.shelly.terminal/files/home/.shelly-ssl/resolv.conf`)** に切替
2. `npm pack @anthropic-ai/claude-code-linux-arm64-musl@latest` を CI に追加 → `libclaude.so` 生成
3. LibExtractor に `libclaude.so`・`libld_musl_shelly.so` を追加
4. `HomeInitializer.kt` の `claude()` bash 関数を `_run_musl` 相当に書き換え (BASHRC_VERSION 43)
5. HomeInitializer で `$HOME/.shelly-ssl/resolv.conf` を初期生成 (nameserver 8.8.8.8 / 1.1.1.1)
6. APK install → Shelly 実機で `claude --print` 完走確認
7. 毎日 cron で claude-code 最新版を pull → 24 時間以内に Anthropic リリースに追従する自動ビルド

#### 残る未検証項目
1. ~~musl-gcc で shim ビルド~~ → 完了、**LD_PRELOAD 方式は不可** と判明
2. ~~custom musl libc build~~ → **完了、end-to-end 成立** ✅
3. **Shelly 実機 (非 Termux)** で musl binary の dlopen が `libexec_wrapper.so` と干渉しないか (Termux では `env -i` で回避したが、Shelly 経由では `libexec_wrapper` が必ず LD_PRELOAD される)
4. **JIT / signal handler** で crash しないか — 長時間対話試験
5. **Play Store 配布時の execmem policy** — app_data からの実行可能 mmap は neverallow policy に触れる可能性、F-Droid/GitHub Releases なら問題なし
6. **APK サイズ +221 MB (596 MB → 817 MB)** — OTA / 初回 DL UX への影響、optional download UI は v0.1.2 以降

**優先度**: P1 (v0.1.1 目玉機能「Android で最新 Claude Code を動かせる唯一のアプリ」)

**関連**:
- [#50270 claude-code 2.1.113+ broken on Termux](https://github.com/anthropics/claude-code/issues/50270)
- [tribixbite/bun-on-termux](https://github.com/tribixbite/bun-on-termux) — 同戦略の先行事例
- [guysoft/opencode-termux](https://github.com/guysoft/opencode-termux) — Bun 本体 port (Path F)
- [Bun SEA bundler docs](https://bun.com/docs/bundler/executables)

---

### bug #98 — paste エッジケース 3 件 (Claude レビュー指摘, v0.1.1 IME 改善タイミング)

**発見**: 2026-04-16 v0.1.0 外部レビュー (Claude Opus)
**記録すべきエッジケース**:
1. **Samsung Bookcover BT キーボード** — HW キーボードは IME を経由しないため `commitText` を通らない。`KeyEvent` 経由のペーストが pasteViaEmulator をバイパスする可能性。
2. **CJK 変換中の `commitText`** — Samsung/Gboard は変換確定時に `setComposingText→commitText` を連続発火。multi-line 判定 (`length >= 16`) が誤作動するリスク。
3. **TTS / アクセシビリティ入力** — `AccessibilityService` 経由のテキスト挿入は IME を迂回する。
**優先度**: P3 — v0.1.0 では問題にならない。v0.1.1 の IME 改善タイミングで DEFERRED.md から拾い上げる。

---

### Play Store 配布時の SAF 並行実装 (Claude + Perplexity レビュー指摘)

**背景**: v0.1.0 は MANAGE_EXTERNAL_STORAGE で /sdcard を直接読み書き。GitHub Releases / F-Droid 配布では問題ないが、Play Store は all-files-access に対して審査制限がある。
**修正方針**: SAF (Storage Access Framework) ベースの「ファイルをインポート」UI を並行実装して、MANAGE_EXTERNAL_STORAGE がなくても最低限の外部ファイル取り込みが機能するようにする。
**トリガー**: Play Store 配布を本格検討するタイミング。
**優先度**: P3 (配布チャネル拡大は v0.2.0+ の話)

---

### bug #65 Case B — 真の Immortal Sessions (対話状態保持)
- **現状**: Wave D で Case C (transcript replay) を実装。見た目は「続きから再開」に見えるが vim / claude --continue / REPL の対話状態は失われる
- **Case B 方針**: fork 親を TerminalSessionService (FG service) に移動、sessionRegistry を Service の Binder 経由で Module から再取得可能にする
- **工数**: ~300 LoC Kotlin (Binder plumbing, Service lifecycle, event emitter 再配線)
- **Why not now**: v0.1.0 は Case C で十分、Case B は独立した大型タスク
- → sync: v0.1.1 milestone の目玉機能候補

### i18n: `t()` 呼び出しの `useTranslation()` 移行
- **現状**: Wave E で `<Stack key={locale}>` hack を入れ、EN/JA 切替は即反映。完全移行 (40+ ファイルの module-scope `t()` → `useTranslation()`) は実装中
- **Why not now**: 応急対応で動くので最優先ではない
- **スコープ感**: 半日〜1 日の機械的置換

### インライン IME compose preview
- **現状**: v0.1.0 では **採用せず** (`setComposingText` を PTY に書かない方針)
- **理由**: Android IME compose の state management が PTY stream と根本的に整合しない (Typeless / Samsung Keyboard / Gboard それぞれ別挙動、二重化や first-char 消失を誘発)
- **将来案**: Shelly 自前の compose preview レイヤーを PTY 上にオーバーレイ描画 (iTerm2 方式)、IME からは候補 string だけ受け取る
- **スコープ感**: 数日〜1 週間、別プロジェクトレベル
- → sync: `docs/RELEASE-v0.1.0.md` の "Known issues" に "No in-line compose preview on the terminal row — use your keyboard's candidate bar" と明記

### アプリアイコン + Play Store / F-Droid 配布
- **現状**: アイコンは `assets/images/icon.png` に配置済 (v0.1.0 で shipping)、Play Store / F-Droid 配布は未着手
- **Why not now**: 最初の OSS リリースは GitHub Releases のみで開始、配布先追加は反響を見てから
- → sync: README Status 表で `Distribution channels (Play Store / F-Droid) | 🟡 GitHub Releases only for now`

### PR 動画の自動生成
- ワイヤレス ADB + `screenrecord` + ffmpeg で Termux 内完結
- MEMORY.md の「やりたいことリスト」参照

### 開発特化キーボードアプリ
- Nacre の後継、分割型レイアウト、トラックボール
- MEMORY.md の「やりたいことリスト」参照

### Codex Agent Chat の Watch / Shelly-owned STT 拡張
- **優先度**: P3
- **現状**: `docs/superpowers/specs/2026-06-02-codex-agent-chat-ui-design.md` で V1 は Shelly 本体の `TextInput` ベース Agent Chat に限定。Type-less など外部入力ツールが文字を入れる前提で、Shelly 側の mic button / speech recognition / Galaxy Watch reply は入れない。
- **Why not now**: Codex JSONL ↔ PTY session binding と安全な reply routing が先。Watch や Shelly-owned STT を同時に入れると、バグの切り分け対象が UI / native event bridge / audio focus / wearable transport に分散する。
- → sync: `docs/superpowers/specs/2026-06-02-codex-agent-chat-ui-design.md`

### UI セルフチェック機能
- ワイヤレス ADB 経由でスクショ → マルチモーダル AI に UI/UX バグ検出依頼
- MEMORY.md の「やりたいことリスト」参照

### CRT エフェクト強化
- Terminal + Chat の GPU シェーダー実装
- MEMORY.md の「やりたいことリスト」参照

### Terminal pane wallpaper transparency re-enable
- **優先度**: P3
- **現状**: build 1560–1565 の実機確認で、Terminal pane の native surface / Termux color default / GL surface が wallpaper や panel tint を拾い、プロンプト表示・新規タブ・IME resize・設定パネル表示時に全面グレー化する回帰を確認。安定性優先で Terminal pane は opaque black に fail-closed した。
- **Why not now**: ターミナルの主機能は文字の視認性と IME/PTY 安定性。wallpaper 透過を維持すると Android compositor / RN panel / Termux palette / GL renderer の境界で再発しやすく、B2 検証の本線も妨げる。
- **戻す条件**: TerminalView(Canvas) と GLTerminalView の両方で first frame / theme apply / new tab / split layout / IME resize / settings modal 背面の実機スクショを取り、黒以外の背景が出ないことを証明する。戻す場合も設定フラグで既定 OFF から開始。
- → sync: Terminal pane は当面 wallpaper 透過対象外。Browser/AI/Markdown pane の wallpaper 表示は維持。

---

## History

- **2026-07-07（さらに続き2）**: **NOTIFY-001 実機end-to-end検証 完了 + 実バグ2件発見・修正（commit `3538894a`、両ブランチ push）**。ユーザーの実機（scrcpyミラーリング経由でリアルタイム観察）で、Increment 1+2 の全経路を初めて通しで検証。**手順**: ConfigTUIの「Notification Access (OS)」タップ→Android設定でShellyの通知アクセスを許可→戻る→`@agent`で自然文からテストエージェントを2体作成（action=notify、Daily schedule、Notification Triggers欄に実アプリのパッケージ名を指定）。**重要な学び**: Confirmカードで Schedule=「Once」を選ぶと「今すぐ1回実行して保存しない（ephemeral、確認カード本文に "not saved" と明記）」という意味になり、Notification Triggersを設定しても即座に破棄されて二度と発火しない——通知トリガーを機能させるには Daily/Weekly/Every N min のいずれかを選んで永続登録させる必要がある（Onceは「今すぐ実行」専用UXであり、agent-manager.tsやAgentConfirmCard.tsxの設計としては正しい既存仕様だが、この機能のテスト観点では要注意点としてここに明記）。またAgentConfirmCard.tsxはcreate-onlyで既存エージェントの`notificationTrigger`を後から編集するUIが無い（agent detail popupはRun Now/Pause/Closeのみ）ため、値を変えたい場合は作り直しが必要——これはIncrement 2のスコープ外として許容し、Increment 3以降のUI課題として持ち越し。**✅ コア機能は実機で完全に動作確認**: logcatに `Notification from com.readdle.spark triggering agent agent-mra4ldax (tainted run)` → `AgentRuntime: ... unattended=false tainted=true ...` が記録され、通知パッケージ名一致→即時ACTION_RUN_AGENT発火→tainted=trueがPlanSpec executorまで正しく伝搬することを実証。OS許可チェック（`hasNotificationListenerAccess: granted=false`→ユーザーがSettingsで許可→以降の通知が正常にcaptureされる）、内部フラグ読み取り（`getNotificationTriggerEnabled: enabled=true`）も実機ログで裏取り。**🐛 実バグ発見・修正1（本エントリの主眼）**: メールアプリ（Spark）が1件の新着メールに対して短時間に複数回の通知post/remove/updateイベントを発生させ（Android的にはよくある挙動）、そのたびに独立してマッチ・発火してしまい、**約6秒間で同一エージェントが10回近く実行される**ことが判明（ユーザーが通知シェードで重複した承認要求通知の山を実際に目視、logcatでも`onStartCommand`/`WakeLock acquired`/`AgentRuntime starting`が多重に記録されているのを確認）。**修正**: `ShellyNotificationListener.kt`に60秒のper-agentデバウンスを追加（`companion object`内の`ConcurrentHashMap<String, Long>`でエージェントIDごとの最終発火時刻をin-memoryのみで記録、新規永続化なし）。companion objectに置く理由は、Android がプロセス生存中に`NotificationListenerService`のインスタンスを再生成しうるため（`onListenerDisconnected`/再bind等）、instance fieldだと再生成のたびにデバウンス窓がリセットされてしまうことを避けるため。**軽量レビュー（general-purpose、8項目）で全項目クリア**：境界条件（ちょうど60,000ms経過時は発火許可、意図通り）／スレッド安全性（get→putの非アトミック性は理論上のTOCTOUだが、`NotificationListenerService`のコールバックは単一バインダースレッドで逐次配信されるためAndroidの実際の配信モデル上は現実的な懸念ではないと判定）／デバウンスの粒度（package単位ではなくagentId単位で正しい設計）／既存の動作確認済み経路への回帰なし／companion object配置の妥当性／新規永続化なし／doc comment正確性／コメントバランス（今回のsessionで踏んだKotlinネストコメントバグの再発なし、6/6均衡を独立確認）——ブロッキング事項ゼロ。**次**: Increment 3候補として、既存エージェントのnotificationTrigger編集UI、デバウンス窓のユーザー設定可能化（現状は固定60秒、over-engineeringを避けるため今回は見送り）、RemoteInput返信・DM-pairingは引き続き別スコープ。

- **2026-07-07（さらに続き）**: **NOTIFY-001 Increment 2 実機検証で発覚した実バグを修正（commit `d886df68`、両ブランチ push）**。ユーザーが実機でビルドを更新し設定画面のスクリーンショットを共有 → **「Notification Triggers」がどこにも無い**と判明。調査の結果、**このアプリには設定UIが2系統存在する**ことが判明: `components/config/ConfigTUI.tsx`（`shelly config`コマンド経由でのみ到達、CLAUDE.mdはこちらを「歯車ボタン or `shelly config`」と誤記していた）と `components/layout/SettingsDropdown.tsx`（実際に`AgentBar.tsx`の歯車アイコンが開く、ユーザーが日常的に触る本当の設定画面）。Increment 2 は前者にのみ実装しており、後者には一切到達していなかった＝**機能は正しく動くが誰にも発見できない状態で着地していた**。**この種の齟齬は事前のExplore調査だけでは検出できず、実機での実タップによる確認で初めて発覚した**（ソースコード上は`ConfigTUI.tsx`が"設定UI"として自然に見えてしまう）。**修正**: `SettingsDropdown.tsx`の`AgentsSection`（"AI Agents"セクション）に同じネイティブブリッジ呼び出し（`getNotificationTriggerEnabled`/`setNotificationTriggerEnabled`/`hasNotificationListenerAccess`/`requestNotificationListenerAccess`、ネイティブ側は無変更）を使うトグル+アクション行を追加。実装パターンは同ファイル内の`ScouterSection`（`visible`prop経由でシート表示のたびにネイティブ状態を再読み込みするasync load/toggle）を精密に踏襲——`AgentsSection`はそれまでZustand storeの値だけを読む純粋な設定コンポーネントだったため、ネイティブ非同期状態を扱うのはこのセクション初。i18nキー11件をen/ja両方に追加（この呼び出し元ファイルには`common.ok`的な汎用キーの慣習が無いことを確認した上で専用キーを新設）。**軽量レビュー（general-purpose、8項目）で全項目クリア**：prop threading（`AgentsSection`の呼び出し箇所は1箇所のみで正しく更新）／`useEffect`依存配列の健全性（`loadNotificationTrigger`は空配列closureで安定、`visible`遷移時のみ再発火）／トグル関数の依存配列に現在値を含み陳腐化なし／二重タップガード（`disabled={busy}`をScouterSectionと同一パターンで適用）／i18nキー完全一致／JSX配置の健全性／`ConfigTUI.tsx`とネイティブ`.kt`は一切変更なし——ブロッキング事項ゼロ。`ConfigTUI.tsx`側は`shelly config`経由の副次的な到達経路として残置（削除不要）。**教訓（今後のUI系Increment全般に適用）**: 設定/UIに関わる機能を実装したら、ソースを読んだExplore/Planの結論だけで「これが正しい画面」と確定させず、**実機で実際にそのUIをタップして到達できるか**を検証ステップに明示的に含める。今回はユーザーが偶然スクリーンショットを送ってくれたことで発覚したが、本来はエージェント側の検証チェックリストに組み込むべき教訓。**オフラインゲート**: `tsc --noEmit` PASS。**次**: 残る実機検証（トグルON→OS許可画面遷移→許可→エージェント作成時にパッケージ名指定→実際の通知でtainted run発火をlogcatで確認）。

- **2026-07-07（続き）**: **NOTIFY-001 Increment 2 着地（commit `8fdb3dae`、両ブランチ push、offline 検証済み・実機検証は未実施）**。Increment 1（バックエンドのみ、UIから到達不能）に欠けていた設定UIとネイティブブリッジを追加し、機能を実際に到達可能にした。**着手前にExploreサブエージェントで現状照合し、ハンドオフ前提の一部が古いと判明**: `AgentConfirmCard.tsx` は create-only な単一の confirm-card ウィザードで edit 専用画面は無く、既存 agent の編集は `store/agent-store.ts` の `updateAgent(id, partial: Partial<Agent>)` 経由（`notificationTrigger` は既に `Partial<Agent>` 経由で書き込み可能＝このパスは変更不要と判明）。実際の `createAgent()` 呼び出し元は `AgentConfirmCard.tsx` 自身ではなく `hooks/use-ai-pane-dispatch.ts` の `confirmAgentDraft`（要修正ファイルとして追加発見）。ConfigTUIには `notificationListenerEnabled`（内部ドーマントフラグ）を切り替えるブリッジ自体が存在せず（OS側のNotification access特別許可の確認/要求関数`hasNotificationListenerAccess`/`requestNotificationListenerAccess`はIncrement 0時点でネイティブに存在したが、TypeScript宣言が無くJSから呼べない状態だったことも判明——今回ついでに宣言を追加）。**実装（全てサブエージェントに委任、4段階・一部並行）**: (1) `TerminalEmulatorModule.kt` に `getNotificationTriggerEnabled`/`setNotificationTriggerEnabled` AsyncFunctionを追加（`ShellyNotificationListener`の`PREFS`/`ENABLED_KEY`を`private`から`const val`に可視性拡張して直接参照、文字列リテラルの二重管理を回避）、`TerminalEmulatorModule.ts`に4関数分（新規2＋未宣言だった既存2）のTS宣言を追加。マニフェスト変更は不要（SharedPreferences読み書き＋既存登録済みコンポーネントの組み合わせのみ）。(2) `lib/agent-manager.ts`の`createAgent()`に`notificationTrigger`パラメータを追加、新規テスト`__tests__/agent-manager-create.test.ts`（このファイル自体の`createAgent`直接カバレッジは今回が初）で`null`デフォルト（`undefined`ではなく`null`——ネイティブ側`JSONObject.optJSONObject`が`JSON.stringify`後の値をそのまま読むため、この違いは実際に意味を持つ）をassert。(3) `AgentConfirmCard.tsx`にカンマ/改行区切りの自由入力欄を追加、Androidパッケージ名の形状に緩く合致する正規表現（`ANDROID_PACKAGE_NAME_RE`）でバリデーション（不正トークンは静かにスキップしvalid/skipped件数のみヒント表示、ブロッキングエラーにはしない）、アプリ全体のフラグがOFFの時は「設定で有効化が必要」というヒントを表示（フラグ状態を隠さず正直に見せる方針、マスタートグルとエージェント個別設定を独立して扱えるようにするため常時表示を選択）。`agentcard.notification_trigger_*` の4キーをen/ja両ロケールに追加。(4) `ConfigTUI.tsx`のSafetyセクションに、内部フラグのbooleanトグルと、OS許可の確認/要求を行うactionボタンを追加（この画面はi18n化されていない既存の慣習を確認した上でハードコード英語文字列のまま追加、無理にi18n化しない判断）。**プッシュ前敵対レビュー（general-purpose、8項目）で全項目クリア**：正規表現バリデーションの安全性（trim後にマッチさせるためCRLF/制御文字混入は事前に排除、大文字小文字はケースセンシティブなKotlin側`==`比較との整合を確認——大文字パッケージ名を入れても実害はなく単に一生マッチしないUX上の落とし穴に留まる、セキュリティ上の問題ではない）／新規SharedPreferences書き込み面（既存の全AsyncFunctionと同じExpo Modules JSIブリッジの信頼境界であり新種の露出ではない）／`const val`可視性変更による名前衝突なし（`AgentAlarmScheduler`/`ScouterCodexPet`の同名`PREFS`はそれぞれ別のcompanion objectに`private`のまま存在し曖昧解決の余地なし）／UI状態の陳腐化（confirm-card表示中にConfigTUIでフラグを変更されるとヒントが古いままになりうるが、このファイル唯一の`useEffect`パターンであるmount時ロード方式からの逸脱ではなく許容範囲）／ConfigTUIのSettingDef key⇔switch-case文字列の一字一句一致確認／i18nキー4件のen/ja完全一致／Kotlin/TS構文健全性／新規テストの実効性（モック4件すべて`agent-manager.ts`の実import経由で必要と確認）——ブロッキング事項ゼロ。**オフラインゲート**: `tsc --noEmit` PASS（新規エラーゼロ）、full jest（既存25件のWindows環境依存の既知失敗のみ、`git stash`でベースラインと完全一致を確認——新規リグレッションゼロ、新規テスト2件はpass増）。**次**: 実機検証（ConfigTUIトグル→OS許可画面遷移→許可→エージェント作成時にパッケージ名指定→実際の通知でtainted run発火をlogcatで確認）が残る。RemoteInput返信・DM-pairing・アプリピッカーUI（自由入力の代替）は引き続きスコープ外。

- **2026-07-07**: **NOTIFY-001 Increment 1 着地（commit `71f15f6e`、両ブランチ push、offline 検証済み・現状 dormant/UI無しで到達不能）**。前回セッションで確定した設計（受信箱ではなく「対象アプリの通知が来たら即座に1回限りのエージェント実行」／taintは粗粒度／対象アプリは許可リストで限定／RemoteInput返信とDM-pairingは別Increment）を、新セッションでExplore/Planサブエージェント2段構えで現行コードと再照合してから実装。**再照合で判明した重要な追加事実**: ネイティブ側がAgent設定をそもそもどう読んでいるかという未解決の疑問（前回ハンドオフの積み残し）は `AgentAlarmScheduler` ではなく `lib/agent-manager.ts:329-340` が書く `$HOME/.shelly/agents/<agentId>.json`（Agent オブジェクト全体を `JSON.stringify` でそのまま書き込み）が唯一の真実の情報源と判明——`AgentRuntime.kt` の `trustedPlanLaunch` が既に同じファイルを読んでいる前例があったのでそれに倣った。**実装（全てサブエージェントに委任、並行/逐次3段階）**: (1) `store/types.ts` に `notificationTrigger?: { packageNames: string[] } | null` を追加（`Agent`型、UIなし・完全未参照で着地）。(2) ネイティブ側で `tainted: Boolean` を `unattended` と全く同じ経路で配線——`TerminalSessionService.kt` に新規 `EXTRA_TAINTED` インテントエクストラを追加し `ACTION_RUN_AGENT` ハンドラで読み取り、`runAgentInBackground`→`AgentRuntime.runAgent`→`runPlanAgent` まで新パラメータとして通す。legacy `.sh` 経路は静的生成スクリプト自体（`lib/agent-executor.ts:1008`、既存の `${SHELLY_CAP_TAINTED:-0}` 読み取りは無変更）には触れず、`AgentRuntime.kt` の実行時コマンド組み立てで `tainted=true` の時だけ `export SHELLY_CAP_TAINTED=1` を都度injectする方式（`SHELLY_AGENT_ESCALATION_PUBLIC_KEY_SHA256` の既存注入パターンと同じ発想）。PlanSpec経路は既存の `--unattended 1` ブロックに倣って `--tainted 1` をexecutor CLI引数に追加。(3) `scripts/shelly-plan-executor.js`（+ byte-identicalなAPKアセットミラー）で発覚した実装の穴——**broker自体（`shelly-capability-broker.js`）は既に `--tainted` CLI引数を完全にパース・`classifyEgress`へ渡せる状態だったが、executor側の `brokerHttpBodyFile`（http.requestオペのみ、fs/exec系オペは`classifyEgress`を通らないため対象外と確認済み）が一度も `--tainted` を渡していなかった**——を `opts.tainted = argTruthy(args.tainted)` として一度だけ設定し参照渡しで `brokerHttpBodyFile` まで届ける形で解消。(4) `ShellyNotificationListener.kt`（本Incrementの核心）——Increment 0 時点ではdormant flagがONでも4フィールドをログするだけだったところに、`.shelly/agents` ディレクトリを直接スキャン（`plans/`配下には再帰しない、`org.json.JSONObject`で1ファイルずつ`runCatching`包み、壊れたJSONが他のエージェントの照合を止めないようにする）し、`enabled==true` かつ `notificationTrigger.packageNames` が通知元パッケージ名と一致するエージェントごとに `TerminalSessionService.ACTION_RUN_AGENT` を `EXTRA_AGENT_ID`＋`EXTRA_TAINTED=true`（interval/cron拡張なし＝`unattended=false`の手動シェイプ）で `context.startForegroundService` 直接起動するロジックを追加。STOP-ALLキルスイッチは`TerminalSessionService`側で既に効くため二重実装せず。**プッシュ前敵対レビュー（general-purpose、8項目の攻撃観点を明示指定）で全項目クリア**：JSON解析の安全性（1ファイル単位で`runCatching`、壊れたファイルが他をブロックしない）／ディレクトリトラバーサル不可（packageNameはメモリ内の文字列比較にのみ使用、パス構築に一切使われない）／taintバイパスの全経路追跡（`fireAgentRun`で常に`true`固定→各層とも参照渡しで再defaultされる箇所なし、既存の他呼び出し元＝`AgentAlarmScheduler`/`TerminalEmulatorModule`/`ScouterWidgetProvider`は`EXTRA_TAINTED`を渡さないので`getBooleanExtra`のfalseデフォルトに正しくフォールバック）／byte-parity（`cmp`で確認）／マニフェスト変更不要（Increment 0で登録済みの2コンポーネントを再利用、Intentエクストラはマニフェスト宣言不要）／Increment 0のdormancyテスト(`__tests__/notify-listener/parity.test.ts`)への回帰なし——のみ「同時実行数の上限なし」（`activeAgentRuns`はFGSライフサイクル用カウンタでしかなく同時実行数の上限機構ではない、CAP-001予算ファイルも起動毎にリセットされる）を発見したが、**alarm/widget/manual等の既存トリガー経路も同じ形で無制限であり本diffが新規導入したものではなく、かつ`notificationTrigger`を設定するUIが存在しない現状では到達不能**と判定、non-blocking follow-upとして記録のみ（本Incrementのブロッカーではない）。**オフラインゲート**: `tsc --noEmit` PASS（新規エラーゼロ）、関連Jestスイート（`plan-executor-parity`／`notify-listener/parity`／`capability-broker`／`capability-envelope`）で新規リグレッションゼロ（`capability-broker.test.ts`のFS-001/EXEC-001シンボリックリンク関連9件の失敗は、変更前ベースラインでも同一に再現するWindows環境依存の既知問題と`git stash`で独立確認——本diffとは無関係）。**次**: 通知トリガーを実際に設定するUI（Increment 2、ConfigTUIかagent編集画面に許可リストpicker）と、NotificationListenerServiceのSpecial Access権限をユーザーが実機で有効化した上でのend-to-end device-verifyが残る。RemoteInput返信・DM-pairingは引き続き別Increment。

- **2026-07-04（続き）**: **NOTIFY-001 Increment 1 の設計方針を確定（実装は未着手・次回セッションで再開）**。Increment 0（純dormant配線、`b50af53e`）着地後、ユーザーと Increment 1（実際にエージェントへ反映する段階）の設計をAskUserQuestion形式で協議。**確定した設計**: ①トリガーモデルは「受信箱に保存して後でクエリ」ではなく**「対象アプリの通知が来たら即座に1回限りのエージェント実行を起動」**（ユーザーからの明確な理由: 受信箱ディレクトリを新設すると「フォルダが汚れる」＝永続ストレージを増やしたくない、という具体的な却下理由）。②taintは粗粒度（この実行全体を`tainted=true`として扱う、値ごとの精密追跡はしない）。③対象アプリは許可リストで限定（全アプリ無制限ではない）。④返信（RemoteInput）とDM-pairingは完全に別Incrementへ切り出す。**着手前の事前調査で判明した実装規模**（Increment 0より一段大きい）: (a) `Agent`型（`store/types.ts:563` の `schedule: string | null`）に「特定アプリの通知が来たら発火」という新しいトリガー種別が存在せず、型拡張が必要。(b) ネイティブ側で `ShellyNotificationListener`（Increment 0で着地済み、`modules/terminal-emulator/android/src/main/java/expo/modules/terminalemulator/ShellyNotificationListener.kt`）が「どのエージェントを起動すべきか」を判定する新しいロジックが必要（既存の `TerminalSessionService.ACTION_RUN_AGENT` インテント経由の起動＝`AgentAlarmScheduler` がスケジュール発火時に使うのと同じ入口を再利用できる見込み）。(c) taint情報をエージェント実行の全経路（`ACTION_RUN_AGENT` インテント → `runAgentInBackground` → executor起動）に通す配線が必要——既存の `unattended` フラグが全く同じ経路を通っている前例（`TerminalSessionService.kt:39,83,111`）があるので、それに倣える見込み。**この規模の実装は同一セッション内では着手せず、次回改めて設計を固めてから実装に入る方針でユーザーと合意**（「今夜はここで区切る」を選択）。**次回セッション再開時に必要な作業**: 上記(a)(b)(c)の3点を具体的な実装タスクに分解 → Plan/Explore サブエージェントで `TerminalSessionService.ACTION_RUN_AGENT` の正確な呼び出し規約と `unattended` フラグの配線経路を精読 → dormant/flag-gated で実装 → プッシュ前敵対レビュー → device-verify（NotificationListenerServiceのSpecial Access権限をユーザーが実機で有効化する必要あり）。

- **2026-07-04**: **Phase 2 NOTIFY-001 Increment 0 — 通知リスナーの配線（純dormant/plumbing-only）着地（commit `b50af53e`、両ブランチ push、offline 検証済み）**。CAP-001 taint+secretゲート修正（`2ef428ad`）に続き、ユーザーとの安全設計協議（「lethal trifecta」の一般論を踏まえ taint+secret を人間確認必須にする方針で合意、実装順序は「まず読むだけ」で合意）を経て着手。**このincrementは意図的に完全無害**: `ShellyNotificationListener`（`NotificationListenerService` 継承）は dormant flag（`AgentAlarmScheduler.bootAutostartEnabled` と同じ SharedPreferences パターン、既定false）を `onNotificationPosted`/`onNotificationRemoved` の先頭でチェックし、OFFの間は通知内容に一切触れず即return（`BootCompletedReceiver` と同じ dormancy discipline）。flag ON時（この段階ではまだ誰もONにしない）でも `packageName`/`EXTRA_TITLE`/`EXTRA_TEXT`/`postTime` の4フィールドのみを`runCatching`で防御的に読み、ログには文字列長のみ出力（生の通知内容はlogcatに一切出さない）。**エージェントのプロンプトへの反映・永続化・転送は一切無し**（Increment 1で taint 付与込みで別途設計）。**今夜すでに発見したCI prebuild教訓を適用**: `plugins/with-terminal-service.js`（既存の `withAndroidManifest` パターン、`AgentAlarmReceiver`/`BootCompletedReceiver` と同じdedup-then-push）経由で登録＝手動manifest編集のみで済ませる過ちを繰り返さない。**`<service>` の `android:permission` は `<receiver>` とは逆の意味**（bindする側に要求される権限＝`BIND_NOTIFICATION_LISTENER_SERVICE` はsignature-levelでOS以外は保持不可）であることを敵対レビューで独立確認——今夜修正した receiver-level の誤りとは別物で、こちらは標準的かつ正しい宣言。`TerminalEmulatorModule.kt` に `hasNotificationListenerAccess`/`requestNotificationListenerAccess`（既存の `isIgnoringBatteryOptimizations`/`hasAllFilesAccess` ペアと同じ形）。新規権限は `<uses-permission>` に追加していない（実際のgrantはユーザーがSettingsで手動有効化するSpecial Access、マニフェスト権限ではない）。**新規テスト**（`__tests__/notify-listener/parity.test.ts`、boot-autostartのparity testと同型）: plugin実行関数を直接呼ぶ回帰テスト（2回連続実行でも重複しないことをassert）＋dormancy gate・content最小化・flagデフォルトのソース文字列assert。**プッシュ前敵対レビュー（general-purpose）で確認**: dormancy discipline健全・`Bundle.getCharSequence`は型不一致時null返却でcrash経路自体が無い・manifest permission semantics（bind側 vs sender側の違い）を独立検証・plugin dedup実際に有効・全リポジトリgrepでpremature wiring皆無（app.config.ts無変更含む）。offline gate: `tsc --noEmit` PASS、full jest 回帰ゼロ（既知の win32-only 4スイートのみ）。CI dispatch 済み（run `28701011770`）。**次**: Increment 1（taint付与込みでエージェントへの反映を設計）は別途、実装前に再度ユーザーとの設計確認が必要（DM-pairing・返信先allowlist・RemoteInput reply も含む）。

- **2026-07-04**: **CAP-001 §4.3 — tainted+secret ゲートの穴を発見・修正（commit `2ef428ad`、両ブランチ push、offline 検証済み・現状 dormant/無害）**。Phase 2 NOTIFY-001（CRITICAL危険度の通知読取＋返信primitive）の安全設計をユーザーと相談する過程で、既存の `classifyEgress`（`lib/capability-envelope.ts`＋`scripts/shelly-capability-broker.js`＋asset mirror）を精読していて発見。**既存実装は「秘密が別ホストに漏れる」ことは正しく防いでいた**（`ref-host-mismatch` は hard-deny）**が、「汚染された(tainted)入力＋正当な秘密＋正しく紐付いた許可リスト済みホスト」の組み合わせは自動 allow していた**——関数自身のヘッダコメントは「tainted な run は秘密使用or非allowlistホストへの送信を人間承認なしにできない」と明記していたのに、実装は非allowlistホストのケースしかapproveゲートしていなかった。**具体的リスク**: host-binding は「秘密がどこへ行けるか」しか守らず「秘密で何を言うか」は守らない＝悪意ある通知に誘導されたエージェントが、正規の許可リスト済みSlack webhookへ、正規のAPIキーで、攻撃者が仕込んだ内容を投稿してしまう "confused deputy" 型のリスクが残っていた。**ユーザーと「lethal trifecta」（信頼できない入力＋秘密アクセス＋外部送信）の一般論を踏まえて協議し、NOTIFY-001（tainted=trueの最初の実プロデューサー）着手前にこの穴を閉じる方針で合意**。**修正**: `non-allowlist-host` チェックの後に新分岐を追加＝`tainted && authRef` の場合も `decision:'approve'`（新シグナル `tainted-secret-spend`）を返す、既存の `ref-host-mismatch`（hard-deny優先順位を保持）と `non-allowlist-host`（そちらが優先してレポートされる、二重シグナル無し）の順序は崩さない。JS broker と asset mirror へ同一修正を反映＋byte-identical確認。**現状は完全に無害**: `SHELLY_CAP_TAINTED` を実際に `1` にセットする呼び出し元は今のコードベースに一つも存在しない（`lib/agent-executor.ts:1008` が唯一の読み取り箇所、デフォルト `0`）＝この修正は将来 NOTIFY-001 等が taint を実際に立てるようになった時に初めて効く安全網。**新規テスト3件**（`capability-envelope.test.ts` に2件・`capability-broker.test.ts` に1件、実 broker プロセスを spawn して exit code 41 (APPROVAL_REQUIRED) ＋ secret がゲート通過前に一度もメモリに読まれないことまで確認）。**プッシュ前敵対レビュー（general-purpose）で全4象限の分岐順序を追跡・確認**（allowlist×非tainted→allow・allowlist×tainted→approve/tainted-secret-spend・非allowlist×tainted→approve/non-allowlist-host優先・mismatch→常にhard-deny最優先）＝ship-safe。offline gate: `tsc --noEmit` PASS、`cmp` byte-identical、full jest 回帰ゼロ（既知の win32-only 4スイートのみ、stash比較で同一）。CI dispatch 済み（run `28700695344`）。**次**: NOTIFY-001 本体の設計（NotificationListenerService L1権限＋read-only先行実装の方針で合意、DM-pairing・返信allowlistは別フェーズ）。

- **2026-07-04**: **P1 boot-autostart — device-verify クローズ（静的検証で十分と判断、ユーザー承認済み）**。修正済みビルド（versionCode 1733, commit `c85f4ca1`）を実機インストールし、リブート前に `dumpsys package dev.shelly.terminal` の Receiver Resolver Table を確認 → **`android.intent.action.BOOT_COMPLETED:` 見出し配下に `expo.modules.terminalemulator.BootCompletedReceiver` が正しく登録されていることを実機で直接確認**（これが今回の修正の核心＝静的レベルでの根本原因解消の実証）。5回目のリブートを実施したが、ワイヤレスADB再接続に実時間で約48分かかり、logcat バッファ・`dumpsys activity broadcasts history` リングバッファとも起動直後（BOOT_COMPLETED発火の瞬間）の記録を再度上書き済み＝ライブ配信ログの直接確認は今回も不可（1〜4回目のリブートと同じワイヤレス接続起因の制約）。**ユーザー判断で「レシーバーが正しく登録されている」という静的証拠を持って十分とし、ここで区切り**。権限（`RECEIVE_BOOT_COMPLETED: granted=true`）・`stopped=false`・Doze除外（standby bucket=EXEMPTED）・正しい manifest 登録（本チャンクで確認）が揃った状態でシステムが `BOOT_COMPLETED` を配信しない理由は通常のAndroid動作としては考えにくく、残存リスクは低いと判断。**§CC-P1 Phase 1 offline floor 5 primitive、全て着地・修正・静的検証完了**（EVENT-001／MEMORY-001／MODEL-001／signed-approval／boot-autostart）。**任意の追加確認（非緊急）**: 将来 USB 接続下でのリブート検証機会があれば、`AgentAlarmScheduler.bootAutostartEnabled` の dormant ログ（"Boot received; autostart disabled (dormant), nothing to re-arm"）を起動直後に直接捕捉し、ライブ配信を完全実証する価値はある。

- **2026-07-04**: **P1 boot-autostart — BOOT_COMPLETED 非配信の真因を特定・修正（commit `c85f4ca1`、両ブランチ push、offline 検証済み）**。前段（下記2026-07-04の別エントリ）で Samsung Auto-start 設定を疑い、ユーザーに無効化してもらった上で「使用していない場合アプリを管理」もオフにしてもらい、さらに `AndroidManifest.xml` の `<receiver>` 要素についていた誤った `android:permission="android.permission.RECEIVE_BOOT_COMPLETED"` 属性も除去（commit `20ae526c`、実機で妥当性を独立レビュー済み）——**しかしこれらすべての後も4回目のリブートで依然 `BootCompletedReceiver` が一切配信されず**。`dumpsys package dev.shelly.terminal` の Receiver Resolver Table を精査した結果、**`expo.modules.terminalemulator.BootCompletedReceiver` がそもそも登録されていない**（`AgentAlarmReceiver` は登録されているのに）ことが判明。**真因**: 実機からインストール済み base.apk を pull し、コンパイル済みバイナリ manifest を直接 grep したところ `BootCompletedReceiver` の文字列自体が存在しない（`AgentAlarmReceiver`/`RECEIVE_BOOT_COMPLETED` は存在）。ローカルで `npx expo prebuild --platform android` を実行して再現・確認: **CIが実行する `expo prebuild --platform android`（`--clean` 無し）が「android project is malformed」と判定し android/ ディレクトリを丸ごと wipe → config plugin だけから再生成**しており、**config plugin 化されていない手動 XML 編集は毎ビルドで消える**。`BootCompletedReceiver` は commit `58a378834` で `android/app/src/main/AndroidManifest.xml` に直接手書きされただけで対応する config plugin が無かった＝一度も実ビルドに含まれたことが無かった（今夜の permission 属性修正も的外れではなかったが真因ではなかった）。対して `AgentAlarmReceiver` は既存の `plugins/with-terminal-service.js` が `withAndroidManifest` 経由で毎回プログラム的に再登録していたため生き残っていた——**このplugin自身のヘッダコメントが既に「service宣言はAndroidManifest.xml直接編集でなくconfig plugin経由にすべき」と明記していたにもかかわらず、BootCompletedReceiver追加時に踏襲されなかった**。**修正**: `with-terminal-service.js` に `AgentAlarmReceiver` と全く同じパターン（`.find()` で重複防止してから push）で `BootCompletedReceiver`（`exported=true`・`BOOT_COMPLETED` のみの intent-filter・`android:permission` 属性なし）を追加。checked-in manifest 側の手書き記述は`AgentAlarmReceiver`と同じ「二重存在」慣習に合わせてそのまま残置（plugin の dedup チェックが prebuild が wipe しない場合でも重複を防ぐ）。**新規リグレッションテスト**（`__tests__/boot-autostart/parity.test.ts`）: plugin の `mods.android.manifest` 関数を実際に呼び出して（expo-cli が呼ぶのと同じエントリポイント）、両 receiver が登録される・既存の無関係な receiver が保持される・boot receiver が `exported=true`＋permission属性なし・intent-filter が正しい・**2回連続実行しても重複しない（idempotent）**ことを assert＝旧テストはchecked-inファイルを直接読むだけだったので今回のバグを一度も検出できなかった穴を閉じる。**実データで2回検証**: ローカルで `npx expo prebuild --platform android` を2回実行（間に `git checkout -- android/` で復元）、修正前は `BootCompletedReceiver` が regenerate後の manifest から消失・修正後は生存することを直接確認。**プッシュ前敵対レビュー（general-purpose）で確認**: plugin の構造が `AgentAlarmReceiver` と完全一致・xml2js の実際の `Builder`/`Parser` で round-trip 検証・idempotency は実際に2回実行して確認・checked-in manifest に既に手書きの重複が存在するケースでも `.find()` が正しく防止することを実データで確認・テストは pure AST 操作で fs 非依存。offline gate: `npx jest boot-autostart/parity` 8/8 PASS（+1 新規回帰テスト）、`tsc --noEmit` PASS、full jest 回帰ゼロ（既知の win32-only 4スイートのみ、stash比較で同一）。CI dispatch 済み（run `28698027418`）。**次**: このビルドを実機インストールし、5回目のリブートで実際に `BootCompletedReceiver` が配信される（`AgentAlarmScheduler.bootAutostartEnabled` の dormant ログが出る）ことを確認する device-verify が必要。
- **2026-07-04**: **P1 boot-autostart — 実機検証で BOOT_COMPLETED 非配信を検出（未解決、ユーザー確認待ち）**。build 1729（commit `c47ccf7c`、flag 全て OFF、boot-autostart 権限込み）を実機インストール後、flag-OFF dormancy 確認のため2回リブート。`dumpsys activity broadcasts history` を両リブートで確認したところ、**他数十アプリの boot receiver（例: `com.cron.calendar.widget.BootCompletedReceiver`/`com.ttxapps.autosync.app.BootCompletedReceiver` 等）は毎回 DELIVERED として記録されるのに、`expo.modules.terminalemulator.BootCompletedReceiver`（`dev.shelly.terminal`）だけが2回とも配信リストに一度も現れない**＝flag-OFF 状態でも受信自体がされていない可能性（本来は「受信するが no-op」のはずが「そもそも受信しない」）。権限（`RECEIVE_BOOT_COMPLETED: granted=true`）・`stopped=false`・Doze除外（standby bucket=EXEMPTED、deviceidle whitelist 登録済み）・`RUN_ANY_IN_BACKGROUND`/`START_FOREGROUND: allow` は全て正常。マニフェスト宣言（`exported=true`＋`BOOT_COMPLETED` action のみ）も正しい。**最有力仮説**: Samsung 独自の「自動始動(Auto-start)」管理＝Google Play 経由でないサイドロードアプリはこの設定がデフォルト無効になっていることが多く、これが AOSP 標準の権限/Doze チェックとは別レイヤーで BOOT_COMPLETED 配信自体をブロックしている可能性。adb からは確認・変更不可（Samsung 独自設定、標準 `cmd appops`/`settings` provider に露出しない）＝**ユーザーに設定→アプリ→Shelly→バッテリー（または「自動始動」項目）の確認を依頼中**。**別件（今回の検証中に発生、原因未特定）**: 2回目のリブート試行の前後で端末が「起動完了→しばらくして再起動」を繰り返す事象が発生（ユーザー報告）。こちらが明示的に発行した `adb reboot` は1回のみ（2回目は誤操作前にユーザーが reject）だが、その後端末側で自発的な再起動が複数回起きたと見られる。**アプリは `android.permission.REBOOT` を保持しておらず、プログラム的に端末再起動を起こすことは不可能**＝機構的に本アプリのコードが直接の原因である可能性は低いが、タイミング的な相関は残る。その後 uptime 監視（2分間、20秒間隔）で安定を確認、現状は再発していない。原因不明のまま自然収束＝**要注意事項として記録するが、再発時は Safe Mode 起動での切り分けを最初に試す**。**この chunk は device-gated＝offline 実装は完了済み（boot-autostart floor 自体は commit `58a378834` で landed 済み）、残るのは実機での「flag-ON 時に実際に re-arm するか」の検証のみだが、その前段の BOOT_COMPLETED 配信自体が疑わしいため、Auto-start 設定確認が先決**。
- **2026-07-04**: **P1 signed-approval — executor-side verify wiring (Migration step 2 の JS 半分) 着地（commit `c47ccf7c`、両ブランチ push、`SIGNED_APPROVAL_ENABLED=false` で dormant）**。`scripts/shelly-plan-executor.js`（＋asset byte-identical mirror）に、既に署名済みの Tier A escalation-reply 検証器（`shelly-agent-driver.js` の `verifyEscalationReplySignature`/`ensureEscalationVerifierKey`）を Tier B action-approval reply 用に移植: `canonicalApprovalRequest`/`approvalReplySignatureMessage`（`lib/signed-approval/canonical.ts` の固定順タグ付き配列エンコードを verbatim port）、`makeSignedApprovalNonceStore`（in-memory single-use）、`ensureSignedApprovalVerifierKey`（DER 公開鍵 pin・fail-closed）、`verifySignedApprovalReply`（`lib/signed-approval/verify.ts` の check-order を verbatim port）。`requestActionApproval` の `request` に `nonce` フィールド追加。accept path は `SIGNED_APPROVAL_ENABLED && reply に sigAlg/signature/keySha256/nonce` の時のみ署名検証、それ以外は既存の naive equality チェック（変更無し）。**プッシュ前敵対レビュー（general-purpose）で HIGH バグ発見**: `request.requestSha256` が in-memory request object に一度も代入されていなかった＝`verifySignedApprovalReply` の自己整合性チェック（`request.requestSha256 !== expectedRequestSha` where `expectedRequestSha=sha256Hex(canonicalApprovalRequest(request))`）が常に `undefined !== <hash>` で失敗＝**flag を将来 ON にした瞬間、全ての正規 reply も含めて自己 DoS する**（fail-closed なので今日は非露出・`SIGNED_APPROVAL_ENABLED=false` の間は無害）。**1回目の修正は自分で検証して誤りと判明**: `request.requestSha256 = requestSha256`（既存の `sha256File(requestFile)` ローカル変数、ファイル実バイトの hash）を代入する案を試したが、`node -e` で実際に2つの hash を計算し比較した結果 **不一致**（`canonicalApprovalRequest` は固定順タグ付き配列を hash、`sha256File` は on-disk JSON バイトを hash＝別エンコーディング）＝1回目の修正も同じ失敗モードを形を変えて残すだけと判明、破棄。**正しい修正**: `request.requestSha256 = sha256Hex(canonicalApprovalRequest(request))` を `writeAtomic(requestFile, ...)` の**前**に計算・代入（disk 上の request.json に埋め込まれる）。既存のローカル変数 `const requestSha256 = sha256File(requestFile)`（`writeAtomic` の**後**にファイル実バイトを hash、naive equality path 専用）は無変更のまま維持＝2つの異なる意味の hash が共存するが混同されない。`node -e` で自己整合（canonical hash が self-match）＋file-bytes hash との非一致（意図通り）を再度実データで確認してから commit。**新規リグレッションテスト追加**（`__tests__/plan-executor-signed-approval.test.ts`、実 executor を spawn して実際の on-disk request.json を読み、`requestSha256` が canonical hash と一致し file-bytes hash とは異なることを assert）＝既存28テストは `requestSha256` を手で構築していたため今回のバグを一度も検出できなかった穴を閉じる。**独立な2周目レビュー（別 general-purpose subagent、1周目とは別に「疑ってかかれ」と明示指示）で正しさを再確認**: 標準スクリプトを自作して実 executor を spawn・実 on-disk request file を読み・独自に canonical encoding を再実装して hash を再計算＝`request.requestSha256` と一致・`sha256File`/`JSON.stringify` 単純 hash とは不一致（1回目の壊れた修正のパターンを正確に排除できていることを確認）。`canonicalApprovalRequest` が `requestSha256` フィールド自体を読まない（循環参照なし、`lib/signed-approval/canonical.ts:55` で `Omit<ApprovalRequest,'requestSha256'>` として型レベルでも保証）ことも確認。asset mirror は `cmp` で byte-identical、`SIGNED_APPROVAL_ENABLED` は両ファイルで `false` を維持、native `AgentActionApprovalBridge.kt`/`app/_layout.tsx` は無変更（naive path は request-writer/reply-writer 双方が on-disk バイトを都度再ハッシュする設計なので、request.json に1フィールド増えても自己整合は崩れない）。offline gate: `npx jest plan-executor-signed-approval --runInBand` 29/29 PASS、full jest 実行で**回帰ゼロ**（既存の win32-only 4スイート `agent-executor-autonomous`/`capability-broker`/`plan-executor-orchestration`/`plan-executor` のみ失敗、stash 比較で同一）。CI dispatch 済み（run `28694658156`）。**残（Migration step 1・native Keystore signing）**: 生体束縛を伴うかどうかの製品判断が必要（`expo-local-authentication` 依存追加の是非）＝依然 deferred、今回は executor 側 verify（step 2）の JS 半分のみ。
- **2026-07-04**: **P1 MEMORY-001 Steps 3-4 ＋ MODEL-001 Phase B — 実機 shadow soak で実データ確認 VERIFIED（canary branch `claude/p1-shadow-soak`, build 1727, 破棄済み・work-handoff-2qb1xd 本体は不変）**。両 flag（`MEMORY_ENABLED`/`MODEL_ROUTER_ENABLED`）を canary 専用ブランチでのみ一時的に `true` に flip（8件の dormancy-proof テストが意図通り矛盾して落ちる→canary の意図に合わせて4件flip・4件skip、CI緑確認）。MODEL-001 Phase B は本番ログが無かったため canary 限定の一時観測ログ（`ModelRouterPhaseB`）を追加。**✅ MEMORY-001 実機確認**: memory-remember エージェント実行後 `shadow recall DIVERGED for agent <id>: liveKeys=[] shadowKeys=["fact-xxx"]`＝**G2（旧経路）は空のまま、v2 store に新しい fact が実際に書かれている**＝Steps 3-4 の write ルーティング（`persistRememberFact`→`activateMemoryWrite`）が実データで動作確認。既存の記憶なしエージェントは `0 hits match G2`（正しい parity）。**✅ MODEL-001 Phase B 実機確認**: secret 文字列（`sk-test-...`）を含むエージェントで `[ModelRouterPhaseB] secret branch: chosen=local accepted=true` を5回連続一貫して観測＝**MODEL-001 の eligibility selector が実際に選ばれ、fallback ではなく本採用された決定的証拠**（host test の corpus parity だけでなく実機でも secret→local 構造化が機能）。**🟡 未解明（新規発見・別件・非緊急）**: この secret エージェントの実行が `*` flip 下でも **legacy `.sh` 経由**になった（PlanSpec executor への attempt ログが一切無い）。tool は `local`（MODEL-001/fallback どちらでも同じ）なので `PLAN_EXECUTOR_TOOLS`/`PLAN_EXECUTOR_ACTIONS` 上は eligible なはずだが、native `planExecutorEligible` の判定理由がログに出ないため原因不明。**セキュリティ上の後退ではない**（`.sh` も同じ `resolveAgentRoute` の secret 分岐を通るので secret run は経路によらず local 強制は保たれる）。次回 device-verify 時に `planExecutorEligible` へ一時ログを追加して原因特定する価値あり（C-3 の secret-guard × `*` flip の組み合わせは今回が初のテストケース）。offline gate（canary）: tsc PASS、CI quality+build 緑（build 1727 / run 28692876054）。canary branch は今回限りで破棄（merge しない）。**追加ラウンド（同 canary、build 1727）**: **✅ MEMORY-001 recall が model 出力に実際に反映される end-to-end 証明**——2回目の「好きな色は青だと覚えておいて」実行で AI が「私の記憶には『好きな色は青』という事実があります」と正しく回答（recall→prompt注入→model使用の全経路が実データで機能）。**新たな2件の失敗はどちらもインフラ起因**（P1 コードのバグではない・既知のギャップ）: (1) 1回目の memory 実行が `codex.exec failed rc=22` で失敗（escalation ladder が local→…→codex まで昇格し、codex CLI 未認証/未疎通で最終失敗と推定）、(2) secret エージェント再実行も `Local Context Fallback ... Local LLM was unavailable ... http exit=23`（llama-server 未起動、既知＝`LOCAL_LLM_URL` 未整合＋実サーバ未起動の従来からの gap）。**`.sh` vs PlanSpec executor の謎を再評価**: 単純な「secret だから .sh」ではなく、**escalation ladder が複数バックエンドを順に試すため、各試行が個別に .sh/PlanSpec 解決されている可能性が高い**（特に `codex` 経由の最終試行で `.sh` 固有の `pinInjected=true` が観測された＝codex 系試行だけ native が `.sh` に倒す別要因の可能性）。ephemeral な「Once」スケジュールのエージェントは実行毎に新規 agentId になり sidebar にも残らない（"not saved" は仕様通り）ため、この場当たり的な検証では確定不可＝**native ログ追加を伴う専用セッションでの再調査が必要**、非緊急のまま据え置き。
- **2026-07-04**: **CI ビルド破壊の予防修正：`build-android.yml` の codex-termux バイナリ発見ロジックを upstream v0.142.5+ のレイアウト変更に対応（未コミット、`.github/workflows/build-android.yml` のみ変更）**。ブランチ `claude/status-assessment-progress-6yur6m` の直近 CI 失敗（run 28688447399）を調査した結果、根本原因は `DioNanos/codex-termux`（npm パッケージ `mmmbuto-codex-cli-termux`）が v0.142.0→v0.142.5 で `codex-exec.bin`（one-shot exec 用の独立 ELF）を廃止し、`bin/codex-exec` を「`exec "$SCRIPT_DIR/codex.bin" exec "$@"` を実行するだけのラッパースクリプト」に変えたこと（upstream コメント: 「同一 ExecCli を使う `exec` サブコマンドに一本化、V8-linked バイナリを1つ削減（~150MB減）」）。既存の `find -name codex-exec.bin` は v0.142.5+ タルボールに対して空文字を返し、意図的な「fail loud」ガード（存在チェックループ）が正しく発火してビルドを止めていた（設計どおりの防御だが、我々のブランチの pin は v0.142.0 のままなのでまだ踏んでいない＝main が v0.142.5 に上がった後の merge で初めて顕在化する）。**修正**: `codex-exec.bin` を先に検索（より具体的・legacy専用の名前を優先することで、両方存在するバージョンでは real distinct binary が確実に勝つ）、見つからない場合のみ `codex.bin` にフォールバック（`CODEX_EXEC_BIN="$CODEX_TUI_BIN"`）。検索順序が重要：逆順（`codex.bin` を先に「汎用」として検索）だと v0.142.0 でも独立した `codex-exec.bin` が実在するのに TUI バイナリに黙って解決してしまうサイレント regression になる（fail-loud 設計が防ごうとしていたのと同じ種類の事故）＝採用しない。既存の検証ループ（`for f in "$CODEX_EXEC_BIN" "$CODEX_TUI_BIN"; do [ ! -f "$f" ] || FATAL; done`）はロジック変更不要で両方向とも正しく動作＝フォールバック発火時は両変数が同一の実在パスを指すので通過、`codex.bin` 自体が欠落する将来の壊れたタルボールでは両方空になり従来どおり fail loud。FATAL メッセージのみ「codex.bin（と任意で codex-exec.bin）」を期待する表現に微調整。**ランタイム/ネイティブ/JS 側のコード変更は不要**（事前調査で確認済み）：アプリは既に exec モードを `exec` を argv[1] として渡す形で一貫して起動している（例: `shelly-capability-broker.js` の `codex.exec` op は `spawnSync(codexBin, ['exec', prompt])`）ため、`codex-exec.bin` と `codex.bin exec` のどちらが呼ばれても外部から見た挙動は同一。**実データ検証**（ローカルに展開済みの実タルボール2種に対して独立スクリプトで新ロジックを実行、結果は両方向とも期待どおり）: v0.142.0 (`/tmp/codex-inspect/package`) → `CODEX_EXEC_BIN`=`bin/codex-exec.bin`（202,985,472 bytes）と `CODEX_TUI_BIN`=`bin/codex.bin`（242,208,768 bytes）で**別ファイル**（legacy dual-binary 経路）。v0.142.5 (`/tmp/codex-inspect-145/package`) → 両変数とも `bin/codex.bin`（241,978,144 bytes）で**同一ファイル**（フォールバック経路）、検証ループも通過。`bash -n` でステップ全体（409-516行相当）の構文チェック PASS。`.ci-versions/codex-termux.txt` の pin（v0.142.0）はこの修正では変更していない＝このブランチの挙動は今回不変、将来 pin が v0.142.5+ に上がったときに備えるだけの修正。**P2 follow-up（低優先・今は緊急でない）**: pin が v0.142.0 を超えて進んだ後は、`libcodex_exec.so` と `libcodex_tui.so`（jniLibs の2エントリ）が両方とも同一の `codex.bin`（~240MB）由来のバイト同一コンテンツになる＝APK に同じ blob を二重同梱する無駄。将来、LibExtractor 側で「一度だけ展開し、on-device で2つ目のターゲットを hardlink/copy する」重複排除を検討する価値があるが、現在の pin（v0.142.0）では影響しないため急がない。

- **2026-07-03**: **b-2 独立レビュー（クラウド CC）で `__suppressed__` codex gate 穴を発見・修正（commit `37569dc50`、両ブランチ push・署名付き `%G?=G`）**。本家着地済み b-2/C-3 をクラウド CC が read-only `/code-review high` した結果の実バグ。**Finding 1（実バグ・修正済み）**: `unattendedPreflightFailure` が action `__suppressed__` で codex trust check の**前に**早期 return → 無人 suppressed+codex plan（orchestration が post-run restore 前に phantom-kill され stale plan が残り scheduled alarm が直読）が grant 無しで `codex exec`→broker 未媒介 OpenAI egress ＝「無人 codex は egress 前に必ず grant gate」不変の破れ。narrow（on-disk stale plan 前提・単一 uid 脅威モデルは元々改竄想定）だが gate の存在意義そのもの、device-verify 4/4（happy-path）では露出しない。**修正**: codex grant 連言を共有 helper `trustedNativeCodexEscalation` に抽出し draft/notify gate と `__suppressed__` gate の drift を排除、suppressed codex も同 grant を要求（正規の granted+needsWeb suppressed step は通り、grant 無しは fail-closed=skipped・egress 無・draft 無）。**Finding 2（修正済み）**: `REDACT_PATTERNS` が codex ChatGPT OAuth（`~/.codex/auth.json`）の JWT を漏らす → `eyJ…` JWT パターン追加。テスト: `plan-executor-codex.test.ts` に fail-closed 回帰（suppressed+codex+grant無し→skipped・codex.exec audit無・draft無）＋正常系（grant+needsWeb→egress）＝非 tautology 証明。offline gate: tsc PASS、full jest **84 suites / 785 tests** PASS、node --check＋asset parity PASS、`.sh` 不変。**Finding 3（PC-CC へ・native/要実機）**: `AgentRuntime.kt` `readPlanSpecUseGlobalOutput` が parse 失敗時 `true`（executor eligible 側）に倒れ、他の read helper（`.sh` 側 fail-safe）と逆方向。現状 v3 plan は必ず field を持つので非露出だが fail-safe 方向の一貫性の穴＝native なので device-verified 経路で PC-CC 修正推奨。
- **2026-07-03**: **Phase 1 活性化計画を確定（Plan/Explore サブエージェント4体並列スカウトの統合、実装着手）**。Phase 0（strangler default-flip）実機クローズを受け、dormant な Phase 1 floor primitive の「活性化」（flag-ON 本番配線）順序を精査。**確定順序: MEMORY-001 → MODEL-001 → EVENT-001 → signed-approval → boot-autostart**（catalog の substrate 順 EVENT→MEMORY→MODEL から変更）。根拠: (1) **MEMORY-001 first**＝North Star が「永続記憶は fancy 機能より先」（north-star.md:66-80）と明言＋G2 との ranking parity/deriveKey 互換が組込済＝低リスク。ただし深掘りで**最大コスト＝device FsPort（expo-file-system 実装）が未存在**と判明（lib/memory/storage-json.ts は注入 FsPort 前提・host テストは node-fs のみ）＝v1 は「G2 既に動くので基盤強化」・真の価値解錠は Phase 2 semantic recall（embedding port）。(2) **MODEL-001 は drop-in 置換不可**＝resolveAgentRoute（6分岐 guard 連鎖: secret/pins/autonomous-auto/scorer/passthrough、agent-tool-router.ts:128-217）より**狭い** selector。価値は secret→local の構造化（eligibility.ts:39-42 の `isLocal && credentialClass==='local'` 連言＝live より強い）。**registry に Gemini-web エントリ欠落**（registry.ts は perplexity のみ web:true・live ladder は general web で Gemini grounded 優先）＝naive flip は research routing を劣化させる real gap。安全な第一歩＝**Phase A shadow**（live と並走計算・secret 不変のみ assert・pins/auto は known-divergent として除外）。(3) **EVENT-001 の真の活性化は L・最高リスク**＝alarm→dispatch は native 完結（AlarmManager→FGS→runAgentInBackground、JS 不経由）で、正しい consumer は native 再実装（Android-14 idle-fire 修正 `TerminalSessionService.kt` を書換）＋schema mirror 必須。JS consumer は RN thread が背景で死んでいるため不可。→ MEMORY/MODEL 後に延期（inbound/poller も同 queue を使う段で mirror コスト回収）。(4) boot-autostart は EVENT-001 の consumer-owner 決定に依存（先に flip すると re-arm 先を二度書換）＝最後。**着手した実装（サブエージェント2体並列、dormant/flag-OFF）**: (A) MEMORY-001 shadow activation＝`lib/memory/fs-expo.ts`（FsPort の expo 実装・writeFileAtomic）＋G2→v2 importer＋shadow-read 比較器（agent-manager の recall seam に `MEMORY_ENABLED` gate で並走・G2 が authoritative のまま・divergence を logInfo）、(B) MODEL-001 Phase A＝`lib/model-router/shadow.ts`（live vs eligibility の比較器・secret 不変 assert・known-divergence 分類）＋corpus parity test＋registry Gemini-web gap 修正。**両方着地**（commits: memory shadow、model-router shadow、両方 dormant/flag-OFF）。プッシュ前敵対レビュー（general-purpose）で **no blocking findings**＝(A) load-bearing 4点確認（flag-off で完全 dead code・shadow 失敗は catch 二重ガードで live に絶対波及しない・fs-expo の atomic write crash window は shadow store のみ＝G2 は無傷・leaf module import で index 経由の host test は expo を transitively load しない）、(B) secret 不変が **either 側**（live guard==='secret' OR shadow scanForSecrets 検出）でトリガー＝replica-drift で見逃しても vacuously pass しない設計・registry web 修正は ladder と一致（general web→Gemini（cost low）が Perplexity（cost medium）より先）。offline gate: tsc PASS、自エリア 93/93 緑、full jest 実行で**回帰ゼロ**（stash baseline で既存4スイート・25件の win32-only 失敗〔plan-executor-orchestration flaky loopback／capability-broker symlink／agent-executor-autonomous ENAMETOOLONG／plan-executor `C:\C:\` path〕と完全一致）。**次**: 両 shadow を実機で soak（MEMORY: shadow-read divergence ログを実データで確認／MODEL: corpus 外の実 agent で secret 不変を確認）→ 段階的 flag-ON。**2026-07-03 夜 追加着地（実機不要分を一気に、両方 dormant/flag-OFF）**: (C) **MEMORY-001 Steps 3-4**（read+write cutover）＝`MEMORY_ENABLED` true 時に recall を `activateMemoryRecall`（v2 store query→`recordsToRecallContext`）に、write を `activateMemoryWrite`（store put）に切替。null=throw→G2 fallback／''=空、write は false→`writeMemoryNote` fallback＝失敗は今日の G2 挙動に degrade。(D) **MODEL-001 Phase B**（secret-bar 限定 live flip）＝`resolveAgentRoute` の secret 分岐のみ、`MODEL_ROUTER_ENABLED` true 時に MODEL-001 eligibility で選び `chosen && isLocal && credentialClass==='local'` の時だけ採用、他は `onDeviceFallbackTool` fallback＝secret bar 非弱化・always-runnable 保証維持。共有 helper `toRunRequirementsFromAgent`（wiring.ts）を Phase A/B で共用＝drift ゼロ。**両方プッシュ前敵対レビューで no blocking findings**＝flag-OFF byte-identical・**recall された v2 内容は同一 effective prompt に prepend されるので resolve 時 secret-guard scan を通る（secret→on-device 強制は保たれる・bypass 無し）**・secret bar 非弱化・fallback は今日の挙動。offline gate: tsc PASS、自エリア（memory/agent-manager 63・model-router/agent-tool-router 40）緑、full jest **回帰ゼロ**（既存 win32 4スイート・25件のみ）。**残（要実機 soak→flag-ON）**: 両 flag を実機データで soak 後に true 化（MEMORY: divergence 無し確認→本切替→Step5 G2削除／MODEL: corpus外 agent で secret 不変確認→Phase C 全 eligibility）。**EVENT-001（native consumer・最高リスク）＋signed-approval 配線＋Phase 2-5（新規L1権限・computer-use）は実機/段階検証前提で今夜対象外**。
- **2026-07-03**: **C-3 増分1（PlanSpec executor default-flip の *機構*、dormant/flag-gated）着地**（両ブランチ push・CI Kotlin compile 緑／有効化前 device-verify 待ち）。Phase 0 strangler の最終段（`.sh` 退役）の第一歩を、big-bang delete ではなく**reversible な機構**として実装。`AgentRuntime.shouldRunPlanExecutor(homeDir, agentId, unattended)` を拡張＝`SHELLY_PLAN_EXECUTOR_AGENT_ID` が (a) 具体 id → 従来どおり単一 canary、(b) **空 → inert（全員 .sh、デフォルト byte-identical）**、(c) **`*` → `planExecutorEligible` に委譲**（C-3 default flip）。`planExecutorEligible`: plan が存在＋`schemaVersion==3`＋`tool.type ∈ PLAN_EXECUTOR_TOOLS{local,gemini-api,perplexity,cerebras,groq,codex}`＋`action.type ∈ PLAN_EXECUTOR_ACTIONS{draft,notify,webhook,cli,__suppressed__}` の時だけ executor 経路。**unsupported な plan（ab-article-eval/auto→scorer 解決/cli→codex 以外）は自動で .sh に残る**＝flip が実行不能 plan を絶対にルートしない。**carve-out**: `unattended && tool=='codex' && needsWeb` は .sh 温存（native codex-grant emission の実機確認まで＝fail-safe）。**`.sh` 生成は `materializeAgent`（agent-manager.ts:329 `writeFileCommand(scriptPath, generateRunScript(...))`）で維持＝flag off で即 .sh に戻る reversible**。**プッシュ前敵対レビュー（general-purpose）で 8 不変すべて CONFIRMED・ship-safe・compile clean**＝(1) デフォルト inert（`*` 未設定は完全に従来挙動）、(2) exact-id canary byte-preserve（id は "*" と衝突不可）、(3) reversible（.sh 生成維持・STOP-ALL 両経路）、(4) eligibility 正当（unsupported/stale v2 は .sh、executor 側も TOOL_DENY で二重防御）、(5) **carve-out は native grant 条件（unattended+autonomous+codex+needsWeb）より広め＝unattended codex を executor に一切ルートしない＝grant 未確認でも fail-closed 窓なし・3条件整合**、(6) 秘密/egress 追加なし（plan metadata のみ read）、(7) compile clean（`readPlanSpecActionType` は既存 mirror・`in`/`!in` on Set 有効・呼出1箇所更新）、(8) 多重 parse は benign（TOCTOU は締まる方向のみ）。**非blocking**: `*` 有効化時 attended webhook/cli は通知後に approved で発火（承認 round-trip でない＝既存 executor 挙動、B5 follow-up）＝**`*` opt-in doc に明記予定**。offline gate: tsc PASS、parity+agent-plan-spec **19/19**（Kotlin ゲート文字列＋eligibility 語彙＋`.sh` 生成維持を lock）、Kotlin は host 非compile＝CI build で検証。**✅ `*` default-flip 実機 VERIFIED（2026-07-03, build 1711 / run 28648202285）**: `.env` に `SHELLY_PLAN_EXECUTOR=1`＋`SHELLY_PLAN_EXECUTOR_AGENT_ID=*` を設定し、**exact-canary 指定対象ではない** local エージェント `agent-mr48fvtd`（plan: `tool=local`/`action=draft`/`useGlobalOutput=true`/v3）を手動 RUN → logcat `AgentRuntime: Agent agent-mr48fvtd completed via PlanSpec executor`＝**`*` の `planExecutorEligible` 判定で PlanSpec executor がデフォルト経路として発火・完走**＝**`.sh`→PlanSpec strangler default-flip が実機で成立**。承認通知→許可も executor 経路で正常動作。build 1711 install は updater 0B 停止のため端末 curl→`/data/local/tmp`→`pm install -r`（versionCode=1711 確認）で実施。**✅ reversibility（kill-switch）実機 VERIFIED（同 build 1711）**: `.env` に `SHELLY_PLAN_EXECUTOR=0`（last-wins で kill-switch）を追記し同じ `agent-mr48fvtd` を RUN → logcat `AgentRuntime: Agent agent-mr48fvtd starting via Shelly runtime script=.../run-agent-agent-mr48fvtd.sh version=12`＝**flag OFF で `.sh` 経路に即復帰**（`PlanSpec executor` ログ無し）。**＝`*` フリップは「ON→executor / OFF→.sh」両方向が実機成立の完全 reversible strangler**。**✅ content-studio carve-out 実機 VERIFIED（同 build 1711）**: `*` 有効（flag=1）で content-studio エージェント `agent-mr4p6fw5`（drafting prompt「Xに投稿する記事の下書き」→`agentUsesStudioContext`→`useGlobalOutput=false`）を Once RUN → logcat `AgentRuntime: Agent agent-mr4p6fw5 starting via Shelly runtime script=.../run-agent-agent-mr4p6fw5.sh`＝**carve-out で `.sh` に残留**（`PlanSpec executor` ログ無し）。**＝C-3 `*` フリップの全3経路が実機成立: eligible(local)→executor / content-studio→.sh(carve-out) / flag off→.sh(reversible)。C-3 default-flip の device-verify 完全クローズ。** **残（任意・後回し）**: codex research の `*` 下挙動（quota 依存）、studio-context 本移植（carve-out で安全なので低優先）、`.sh` 物理削除（最後）。`*` フル常用は他 cloud tool 型の実機確認後が安全（現状 flag は user が任意に ON/OFF）。**C-3 残**: 増分2＝native codex logcat 確認後 carve-out 撤去、増分3＝parity closure（**一部着地**、下記）、増分4＝`.sh` 生成停止＋`generateRunScript`/`.sh` source 経路削除（one-way door・最後）。
- **2026-07-03 C-3 増分3a（prompt parity closure、host-only）着地**（両ブランチ push・CI 緑）: `.sh` の research-collection contract（Japanese output 強制 `languageDirective`＋詳細な primary-source bullet-list 契約）を `lib/agent-executor.ts` の**共有 helper `buildResearchCollectionPrompt(prompt)`** に抽出し、legacy `.sh`（`generateRunScript`）と PlanSpec executor prompt（`agent-plan-spec.buildExecutorPrompt`）の**両方が同一 helper を使用**＝drift ゼロ。従来 `buildExecutorPrompt` は簡略5行＋language directive 無し（＝`*` flip 時に日本語 research agent が英語出力する degradation）だったのを `.sh` 完全一致に。**`.sh` 出力は byte-identical**（agent-executor の content-assertion テスト全緑で確認、`bash -n` の 4 失敗は Windows arg-limit `ENAMETOOLONG` の既存 flake＝Linux CI 緑・stash 比較で回帰ゼロ）。offline gate: tsc PASS、agent-plan-spec に JP/EN/non-web の contract テスト追加。**増分3b（content-studio carve-out、Increment 0）着地**: `AgentRuntime.planExecutorEligible` に `if (!readPlanSpecUseGlobalOutput(plan)) return false` を追加＝**content-studio agent（`output.useGlobalOutput==false`）は `*` flip 対象外＝`.sh` 温存**。理由＝studio-context（下記）未移植のまま flip すると executor が dedup/AI_CONTEXT 無しで走り degrade する（break でなく degrade だが、`*` が content pipeline を無音で劣化させないため carve-out）。gate を**狭める方向のみ**（.sh に多く残す＝安全）・dormant・parity test に文字列 lock。これで **`*` flip は全 eligible agent で安全**（research=inc3a で full parity／studio=.sh 温存／unsupported=自動 .sh／unattended-codex=carve-out）。**増分3 残（＝studio-context 本移植、Increment 1、後回し）**: (i) **studio-context（`$SOURCE_CONTEXT` 注入）**＝`.sh` は **RUN 時**に AI_CONTEXT.md(先頭8000B)＋各 drafts/sources/obsidian dir の最新6 `.md`(各3000B)＋source-registry.tsv(末尾120行 dedup)＋git log/status を読んで prompt 後段に注入（`agent-executor.ts:2182-2228`、外側 20000B cap、全 backend）。executor へは **RUN 時 file gather（broker fs.read/list か registerSourceUrls 先例の direct-fs）＋共有 pure formatter `buildStudioContextBlock` 抽出＋両 asset 編集＋sha 更新＋device-verify** が要る＝規模大。移植後に carve-out 撤去。(ii) **ab-article-eval tool**＝`.sh` の hybrid A/B eval（~100行）＝大きい・niche、`unsupported`→自動 .sh。auto は scorer/`resolveForAutonomous` が解決＝gap でない。
- **2026-07-03**: **b-2 inc3b（native `AgentRuntime.kt` の codex-escalation grant 発行）実装・敵対レビュー ship-safe・push（CI build が Kotlin compile 検証／実機 verify 待ち）**。b-2 の「unattended codex egress を native で解錠」する最後のコード。`trustedPlanLaunch(homeDir, agentId, plan, unattended)` に codex 分岐を追加＝**agent card が autonomous ＋ action∈{draft,notify}** の上で、**`unattended` かつ version+agentId gated 済み plan の `tool.type='codex'` かつ `needsWeb`** の時のみ `TrustedPlanLaunch(toolType='codex', codexEscalation=true)` を返し、command builder が `--trusted-codex-escalation 1` を発行。codex は per-attempt の **ladder 判断で plan に載る**（agent card の tool は auto/local）ので grant は plan から読む（`readPlanSpecToolType/needsWeb` 新設）。**プッシュ前敵対レビュー（general-purpose）で 9 不変すべて CONFIRMED・ship-safe**＝(1)**grant は unattended 限定**（`unattended` は `TerminalSessionService.kt:109` の alarm intent 由来の Kotlin Boolean＝plan からは立てられない／attended codex は grant 無し＝draft は対話承認＝attended auto-approve を防ぐ）、(2) version+agentId gate が codex read の前（v2/別agent plan は到達不可）、(3) autonomous card 必須、(4) local 経路は不変（codexEscalation 既定 false）、(5) 非codex cloud plan は grant 無し、(6) codexEscalation⇒toolType='codex'（executor 連言を local grant では満たせない）、(7) **needsWeb 型強制は fail-closed 非対称**（native `optBoolean` は文字列`"true"`も真だが executor は strict `=== true`＝危険方向〔executor 許可×native withhold〕は不成立）、(8) malformed plan は grant 無し・crash 無し、(9) **threat model: grant は native launcher の argv 注入のみ＝plan ファイル単独では立てられない**＝legacy `.sh`（needsWeb で無条件 web→Codex）より厳格＝D1/D2 範囲内・退行なし。**非blocking LOW**: (L-1) plan を最大4回 re-parse する冗長（benign TOCTOU＝executor が同一 plan を再検証するので緩まず締まるのみ、既存 `readPlanSpec*` パターン踏襲）＝parse-once は任意の follow-up として据置、(L-2) compile clean。offline gate: parity test 13/13（native↔executor の codex-grant 契約を文字列 lock）、tsc PASS。**Kotlin は host 検証不可＝CI build で compile 検証＋実機 verify**: **✅ (B) executor gate 実機 PASS 4/4（2026-07-03, build 1706 / run 28642699663）**＝直接ハーネス `shelly-b2-codex-verify.js` で Tb2a（grant 無し→egress 前 fail-closed＝skipped・codex.exec audit 無し・draft 0）／Tb2b（grant 有り but needsWeb=false→fail-closed）／Tb2c（grant＋needsWeb→**gate 開通**＝codex.exec audit `egress:unmediated-codex` 出現・codex 不在で status=error は想定内）／Tb2d（鍵漏れ無し）を実機で立証＝**load-bearing 不変〔unattended codex は native grant＋needsWeb の時のみ egress 到達、他は egress 前 fail-closed〕が実機で成立**。inc1/2/3a を実機確認。**🟡 (A) native 発行（inc3b Kotlin）＝logcat は opportunistic 確認に格下げ（ユーザー判断 2026-07-03）**: 静的検証（9不変 ship-safe レビュー＋CI Kotlin compile 緑＋parity test で発行文字列 lock）＋consumer（executor gate）実機 4/4＋fail-safe（未発行でも fail-closed）で実務上十分と判断し、runtime logcat `codexEscalation=true` は**後日の自然なスケジュール発火で確認**する opportunistic 項目に格下げ。理由＝実機トリガーが端末都合で嚙み合わない（下記）。**実機トリガーの知見（次回 logcat 取得時の手順）**: (i) **attended（手動 RUN）は grant を出さない**＝unattended 限定なので**scheduled 発火が必須**、(ii) `am startservice`/`am start-foreground-service` は Knox で shell uid から不可＝**adb 強制発火できない**、(iii) 実際の発火は **STOP-ALL `.halted` sentinel で TerminalSessionService が RUN_AGENT を拒否**していた（`RUN_AGENT refused: agents halted (STOP-ALL) — <id>`）＝サイドバー RESUME で解除要、(iv) スケジュール変更（時刻/interval）は **materializeAgent がプランを再生成**するので、codex plan にしたい場合は**編集後に plan JSON の `tool.type` を codex に再書換**（`node -e` で書換、native は plan の tool.type/needsWeb を読むだけなので出自不問＝正当な検証）、(v) 日次スケジュールは当日ぶん発火後に翌日再武装（`dumpsys alarm | grep dev.shelly.terminal` の origWhen で次回確認）。**残 b-2＝(A) native logcat（opportunistic）＋ C-3（.sh 退役）**＝C-3 は「.sh を無人 research 用に残す安全網」を外す最終段なので、native 発行を1回でも実機で確認してから着手する（それまで .sh 温存＝安全）。**インストール地雷（memo）**: in-app updater が `0 B (0%)` で停止（DownloadManager row 無し・network OK・asset は android-dev release に有り）→ 端末 curl で release asset を取得→`/data/local/tmp` へ cp→`pm install -r`（`/sdcard` は system_server が FUSE 越しに読めず不可）で回避。**再インストール後は必ずアプリを一度起動**して HomeInitializer に新 executor/broker を再展開させてからハーネス実行（さもないと $HOME に旧 v2 executor が残り false-fail）。詳細は memory [[feedback_install_via_in_app_updater]]。
- **2026-07-03**: **b-2 inc3a（foreground ladder codex producer ＋ executor unattended trust gate）着地**（両ブランチ push・CI 検証中）。b-2 の「機能を ON にする」ホスト側。(1) `lib/agent-plan-spec.ts` `toPlanTool`: escalation ladder の CODEX ToolChoice（`{type:'cli', cli:'codex'}`）を PlanSpec `tool.type:'codex'`（authRef 無し＝codex は `~/.codex/auth.json` 自読）に写像＝ladder が codex plan を産めるように。(2) executor `trustedNativeLowRiskAction`: unattended codex を **local より厳格に** gate＝`argTruthy(--trusted-codex-escalation)` ＋ `trustedTool==='codex'` ＋ `plan.tool.type==='codex'` ＋ `plan.needsWeb===true` の**連言**でのみ許可、それ以外は `unattendedPreflightFailure` が **egress 前に** skip（agentId 束縛は関数先頭で共通）。**プッシュ前敵対レビュー（general-purpose）で 8 不変すべて PASS**＝(1)**load-bearing＝grant 無しの unattended codex は codexModelResult（egress）前に skip**、(2) needsWeb 再チェック（改竄 non-research plan は grant 持ちでも fail-closed）、(3) tool/flag binding に cross-authorization 無し（local ブランチは codex plan を通さない）、(4) native-authority＝plan 単独では self-authorize 不可（argv を立てられない）＋inc3a では native 未配線（`AgentRuntime.trustedPlanLaunch:417` が非 local に null＝**codex grant は native 層で完全 dormant**）、(5) attended codex は human-driven で draft は承認経由、(6) auto-approve は draft/notify のみ（webhook/cli は不可）、(7) toPlanTool は cli 閉 union で codex のみ・plan 生成は**信頼境界ではない**（auto/keyword routing も codex plan を産み得るが安全姿勢は executor gate＋native emission が担保）、(8) authRef/secret 漏洩無し。**指摘 LOW（inc2 で書いた「buildAgentPlanSpec は codex を産まない」コメントが inc3a 後は不正確＝plan 生成を境界と誤読させる）を修正**＝コメントを「信頼境界は executor gate＋native emission であり plan 生成ではない」に是正。offline gate: tsc PASS、両 asset byte-identical（`cmp`）、`node --check` PASS、`plan-executor-codex.test.ts`（無grant拒否／needsWeb=false拒否＝cross-platform PASS・非空証明＝成功mock を置いても skipped/codex.exec audit 無し/draft 0／with-grant許可＝Linux CI）＋`agent-plan-spec.test.ts`（codex 写像・unsupported は ab-article-eval に差替）、**回帰ゼロ**（plan-executor.test.ts の既存 11 Windows-path 失敗と同一）。**残 b-2＝inc3b（native＋device）**: `AgentRuntime.kt` が `--trusted-codex-escalation` を **native 再検証（needsWeb・非secret の autonomous research agent）時のみ**発行（現状 `trustedPlanLaunch` は非 local に null＝要拡張）＋device-verify＋C-3（.sh 退役）。inc3b は Kotlin＝**device-only verify**。
- **2026-07-03**: **b-2 inc2（schema v3 ＋ executor codex-dispatch、dormant）着地**（両ブランチ push・CI Linux 緑）。`PLAN_SPEC_SCHEMA_VERSION` 2→3 を lockstep（`lib/agent-plan-spec.ts`＋script＋asset＋`AgentRuntime.CURRENT_PLAN_SPEC_VERSION`、v2 on-disk plan は native gate で fail-closed→再 materialize）、`PlanToolType += 'codex'`。executor に `codexModelResult`（`tool.type==='codex'` 時のみ・`modelRequest`/`brokerHttp` を**バイパス**し broker `--op codex.exec` を呼ぶ＝HTTP でなく spawn）を追加、以降（needsWeb guard／dispatchAction）は web ツールと同一。broker rc を handled soft-failure 契約に写像（rc23→unavailable/transient・他→error、`exitCode:OK`＋`handled`＝プロセス 0 終了で ladder が run-log status を読む）。**dormant**: `buildAgentPlanSpec` は codex を産まず（`toPlanTool` は codex ToolChoice→unsupported→`validatePlan` で hard-deny）、産むのは inc3 の foreground ladder のみ。**プッシュ前敵対レビュー（general-purpose）で 8 不変すべて PASS**＝(3)**load-bearing＝unattended codex は egress 前に fail-closed**（`trustedNativeLowRiskAction` は `local`＋`plan.tool.type==='local'` のみ trust＝codex は unattended pre-IO gate `unattendedPreflightFailure` で `acquireLock`／`codexModelResult` 前に skip、native も codex 用 trust arg を未発行＝inc3）、(2) dormancy、(1) schema lockstep（4 箇所=3）、(4) secret 非漏洩（rc-fail は `redact(out).slice(0,300)`＝`REDACT_PATTERNS` が OpenAI `sk-proj-`/`sk-`/Bearer 等を被覆、audit は metadata のみ）、(6) needsWeb guard 温存、(7) LD_PRELOAD 不変（`codexModelResult` は `--lib-dir` を渡すだけ・broker が codex 孫プロセスにのみ wrapper 再付与）、(8) temp/fd 衛生。**指摘 MEDIUM 1件を修正**＝`SHELLY_CODEX_BIN`（`--codex-bin` の native-pin／host test seam）が `CONFIG_ENV_KEYS` 未登録で `parseConfigEnv` に落とされ、Linux CI の mock-success テスト2件が実質非機能だった→両 copy の allowlist に追加（`parseConfigEnv` 保持を実機外で確認）。レビュー註記: この allowlist は**攻撃面を広げない**（single-uid app-private `.env`＝書ける攻撃者は既に `$HOME/bin/codex`（PATH fallback）を書ける）。offline gate: tsc PASS、両 asset byte-identical（`cmp`）、`node --check` PASS、`plan-executor-codex.test.ts`（codex-absent=cross-platform PASS／mock-success・no-URL=Linux CI）、**回帰ゼロ**（stash 比較で plan-executor.test.ts の既存 11 Windows-path 失敗と同一）。**残 b-2**: inc3 foreground ladder（needsWeb web 失敗→codex escalation、unattended は native `--trusted-codex-escalation` 不在で soft-fail）＝codex plan の producer ＋ AgentRuntime arg ＋ device-verify ＋ C-3（.sh 退役）。
- **2026-07-03**: **b-2 sign-off 取得 ＋ inc1（broker `codex.exec` op、dormant/no-caller）着地**（設計 spec `docs/superpowers/specs/2026-07-03-b2-codex-exec-security-proposal.md`、両ブランチ push）。ユーザーが D1=既定 OFF・native-trust opt-in / D2=限定 egress 例外を受容（Codex→OpenAI のみ・他 host 不可・audit に unmediated 明示）に **sign-off**。これで Phase 0 最後の実質ブロッカー b-2（web→Codex ladder の executor 移植）に着手可能に。**inc1**: `scripts/shelly-capability-broker.js`（＋asset byte-identical）に `--op codex.exec` を追加。これは broker で**唯一 child を spawn し broker-unmediated egress を行う** op（`codex exec <prompt>` が自前で api.openai.com に TLS＝broker allowlist 外）。**セキュリティ設計**: (1) exec-wrapper `LD_PRELOAD=libexec_wrapper.so` は **codex child の env にのみ**再付与（`Object.assign({}, process.env, …)` のコピー、broker node 自身は clean 維持＝bionic node の OpenSSL SIGABRT 回避、`codexAppServerSpawnSpec` 踏襲）、(2) prompt は file 読み→argv 1 トークン（no shell＝injection 不可）、(3) audit は metadata のみ（`egress:unmediated-codex` label・prompt/output/URL/secret 非記録）、(4) 現状 **no-caller の dormant**（executor 未配線＝inc3）。**プッシュ前セキュリティレビュー（general-purpose 敵対 subagent）**: 4 つの load-bearing 不変（broker-node に LD_PRELOAD 非付与／metadata-only audit／no shell／dormant）は全て HOLD・fd leak 無し。指摘は **.sh classification 乖離 2 件（Medium）**＝当初 non-zero exit でも usage-limit を transient に救済し timeout も transient にしていたが、`.sh` `codexExecCommand`+`mark_http_failure`（`lib/agent-executor.ts:2512-2520`,:1115-1120）は **non-zero exit=permanent（usage-limit grep は exit0 の elif のみ）・timeout(124)=permanent**＝strangler の behavior-identical cutover を壊す乖離。**faithful mirror に修正**: 非0 exit は常に permanent(22)、usage-limit 救済は exit0 のみ transient(23)、ETIMEDOUT/ENOENT/EACCES/E2BIG/ENOBUFS は deterministic＝permanent（retry 不能）、genuinely-transient IO のみ transient、ENOBUFS は `truncated:true` audit。offline gate: tsc PASS、broker asset byte-identical（`cmp`）、`node --check` PASS、実機外スモークで op-wiring/usage=44/ENOENT=permanent22/audit-no-leak 確認、**回帰ゼロ**（stash 比較で既存の 9 Windows-path/symlink 失敗＝私の変更起因ゼロ）。新 host test `capability-codex-exec.test.ts`（7 ケース：clean/prompt-literal/exit≠0→permanent/usage-exit0→transient/ENOENT→permanent/audit-unmediated-no-leak）は real child spawn＝**Linux CI/実機で実行、win32 は shebang 非実行のため skip**。**残 b-2**: inc2 schema v3＋escalation trust field / inc3 executor web→Codex ladder 移植（unattended は native trust arg 不在で soft-fail）/ inc4 AgentRuntime `--trusted-codex-escalation`＋device-verify＋C-3（.sh 退役）。
- **2026-07-03**: **⚠️ 新 Manifest 権限追加=要 rebuild・L1 grant — Phase 1 §CC-P1 最終 boot/battery L1 権限（BOOT-AUTOSTART floor）を dormant/flag-OFF で新設**（commit `58a378834`、`cc/phase0-fs-exec`＋`claude/work-handoff-2qb1xd` push 済み・署名付き `%G?=G`・CC self `/code-review high` の finder 4 件を反映）。**`RECEIVE_BOOT_COMPLETED` / `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` を app.config.ts＋checked-in AndroidManifest に追加**＝APK の権限面が変わるので **rebuild 必須**、boot-autostart／Doze 免除は **L1 OS grant（実機でユーザー承認）**。**この chunk は初の device-gated＝offline 緑≠実機緑**（再起動後にエージェントが再 arm・発火するか、Doze を生き延びるかは実機 verify のみ）。中身: AlarmManager の alarm は再起動で消えるので scheduled agent が黙って止まる→ `BootCompletedReceiver`（`BOOT_COMPLETED` のみ＝AOSP protected broadcast、`exported=true`＋permission guard）が boot 時に `AgentAlarmScheduler.rearmAllFromPersistedSchedules` で全 scheduled agent を再 arm。**dormant**: native enable flag（SharedPreferences 既定 false）が全てを gate。`schedule()/cancel()` は flag ON の時だけ persist/forget（OFF 時は cheap な in-memory getBoolean 1 回のみ＝alarm arming は従来と byte-identical）、receiver は OFF 時 no-op。**flag OFF で live scheduling は byte-preserve**。battery は既存の `isIgnoringBatteryOptimizations`/`ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`（TerminalEmulatorModule）を新権限が unblock。`lib/boot-autostart` は再 arm 判断の **host-testable リファレンス**（実 arm は native Kotlin。`planBootRearm` は live persist gate の `cronToIntervalMs` を mirror・scheduler の cron 計算を再利用）。**self review finder 対応**: byte-preservation は intact 確認、intent-filter を **`BOOT_COMPLETED` のみに縮小**（spoofable な `QUICKBOOT_POWERON` と directBootAware 無しでは dead＋MODE_PRIVATE prefs を pre-unlock で壊す `LOCKED_BOOT_COMPLETED` を除去）、planner の purity/lockstep コメントを正直に修正（native 再 arm が authoritative・cron trigger は wall-clock 相対）。offline gate: `pnpm check`(tsc) PASS、full jest **79 suites / 730 tests** PASS（+14 boot-autostart、3 suites。※ push 時に別セッションの device-fix `093beaa99`(LD_PRELOAD unset)＋`374caacb6`(test) を rebase 統合済み＝合流後も緑）、新規 `.sh`/`.js` 無し＝`bash -n`/`node --check` N/A。**Codex device-verify（必須ゲート・この chunk は特に）**: 実機再起動→scheduled agent が再 arm＆発火、Doze 免除リクエストが surface、flag OFF では boot で何も起きない（logcat `BootCompletedReceiver: ... dormant`）。**§CC-P1 完了＝Phase 1 offline floor 5 primitive**（EVENT-001 `eec65284c`／MEMORY-001 `ac41812a6`／MODEL-001 `e5600b952`／署名付き承認 `a15b0e9a4`／boot-autostart `58a378834`、後者のみ device-gated）。**device-verify loop 稼働確認**: 別セッション（PC-CC/Codex）が実機で **LD_PRELOAD→leaf node の bionic OpenSSL crash（既知地雷）を検出し `093beaa99` で修正**＝offline 緑だけでは掴めなかった device-only バグが per-chunk 実機ゲートで捕捉された実例。
- **2026-07-03**: **Phase 1 — 署名付き承認 (SIGNED-APPROVAL) tamper-evident approval floor を dormant/flag-OFF で新設**（commit `a15b0e9a4`、`cc/phase0-fs-exec`＋`claude/work-handoff-2qb1xd` push 済み・署名付き `%G?=G`・CC self `/code-review high` の finder 4 件を反映＝**うち F1 は HIGH の実 forgery バグ**）。低整合な Tier B PlanSpec action-approval reply（現状 sha256(request-bytes)＋expiresAt＋uid 隔離のみ＝**同一 uid プロセスが reply を偽造可能**）を、**署名付き・nonce 束縛・single-use** の record に再表現し、既に署名済みの Tier A escalation 経路（Android Keystore RSA-SHA256／per-request SecureRandom nonce single-use／requestSha256 束縛／公開鍵 sha256 pin）と parity 化。**crypto primitive は新規決定ではなく Tier A が既に使う RSA-SHA256/Keystore/node:crypto を踏襲**（RN 層に crypto dep 無し＝sign/verify/hash は注入 port、実 backend は既存の `AgentEscalationBridge`(native sign)/`shelly-agent-driver.js`(node:crypto verify)。`KeystoreSigner`/`NodeCryptoVerifier` は deferred・flag-gated・非 re-export skeleton。生体束縛＝`expo-local-authentication` 未 dep＝cutover 事項）。`SIGNED_APPROVAL_ENABLED=false`・production 未 import で live approval loop は byte-preserve。純の要＝**検証ポリシー**: request 内部整合＋request/reply 束縛（requestSha256 再計算）＋freshness（expiresAt は request hash 経由で束縛）＋nonce 束縛＆single-use（**署名検証が通った後にのみ consume ＝偽造 reply が有効 nonce を焼けない**）＋アルゴリズム pin＋公開鍵 pin、各チェック fail-closed で理由付き。**self review finder 対応**: **F1(HIGH)** canonical request が free-text フィールド（preview/command/destinationHost/safetyReason）を生 `'\n'` join＝**非単射**→同一 uid 攻撃者が requestSha256 が衝突する別 request を作り正規の署名済み reply を流用可能（authority 偽造）→**単射な JSON 配列エンコードに修正**（Tier A の JSON バイト hash と一致）＋delimiter-collision テスト、**F2** `sigAlg` を検証前に allowlist pin（algorithm-confusion 防御）、**F3** reply.by=='human' を検証、**F4** 空 pin を fail-closed。offline gate: `pnpm check`(tsc) PASS、full jest **76 suites / 716 tests** PASS（+29 signed-approval、5 suites）、新規 `.sh`/`.js` 無し＝`bash -n`/`node --check` N/A。**実機待ち＝無し**（dormant・純ロジック・host テストで閉じる）。**cutover の効用**: `AgentRuntime.trustedPlanLaunch` の TODO「PlanSpec integrity is signed になるまで local-only draft/notify に留める」を満たし、署名済み human reply で cloud/webhook/cli も gate 可能に。**§CC-P1 残り＝boot/battery L1 権限のみ**＝**pure offline floor ではない**（新 Manifest 権限 `RECEIVE_BOOT_COMPLETED`/`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`＝**APK rebuild＋L1 grant 必須**、着手時はコミット/レポート先頭に明示）。**Phase 1 offline floor 4 primitive 完了**: EVENT-001(`eec65284c`)＋MEMORY-001(`ac41812a6`)＋MODEL-001(`e5600b952`)＋署名付き承認(`a15b0e9a4`)、全 dormant/flag-OFF/offline-closed。
- **2026-07-03**: **Phase 1 P1-3 — MODEL-001 eligibility-first model router を dormant/flag-OFF で新設**（commit `e5600b952`、`cc/phase0-fs-exec`＋`claude/work-handoff-2qb1xd` push 済み・署名付き `%G?=G`・CC self `/code-review high` の finder 3 件を反映）。run の**宣言的要件**（taskKind/needsWeb/**touchesSecrets**/unattended/budget＝booleans/enums のみ、生テキスト・秘密値は router 境界に載せない）から候補 registry を**まず eligibility で filter → その後 ranking**。**構造的不変＝秘密に触れる run は cloud(non-local) 全モデルから構造的に締め出す**（score ではなく eligibility 述語＝ranking は filter 済み集合しか見ないので cost/preference/latency のどの重みでも barred モデルを再許可できない）。既存の live selector `lib/agent-tool-router.ts::resolveAgentRoute`（imperative な secret→forced-local）を eligibility-first で**再表現**、`MODEL_ROUTER_ENABLED=false`・production 未 import で **live 経路は byte-preserve**。純・決定論（`Date.now`/`Math.random`/`fs`/expo なし、comparator は cost→latency→preference→isLocal→id の total order＝unattended で再現可能）。router は**選ぶだけ**でプロバイダを呼ばず秘密も読まない（`provider-invoke.ts` は deferred・flag-gated・非 re-export、egress は cutover 時に broker 経由）。registry parity: `registry.test` が各 entry の `credentialClass` を live SoT `agent-credential-policy` と突き合わせ＋on-device 1 個を保証。`auto`/`ab-article-eval` は具体モデルでないので registry 除外。**self review finder 対応**: (1)**HIGH＝security 硬化**: 秘密バーが `isLocal` 単独を信頼していた→ライブラリ他者呼び出しで `{isLocal:true, credentialClass:'api-key'}`（egress を isLocal 誤ラベル）を秘密 run に通す穴→**両シグナル `isLocal && credentialClass==='local'` の連言**に変更＝1 フィールドの誤ラベルでは cloud を密輸できない＋mirror test 追加、(3) total-order コメントを重複 id 入力向けに訂正。offline gate: `pnpm check`(tsc) PASS、full jest **71 suites / 687 tests** PASS（+23 model-router、5 suites）、新規 `.sh`/`.js` 無し＝`bash -n`/`node --check` N/A。**実機待ち＝無し**（dormant・純ロジック・host テストで閉じる、EVENT/MEMORY と同様）。**cutover 時に memo すべき fork（floor は block しない）**: (B) 秘密 run で local モデル未インストール時の disposition＝deny(`chosen:null`) / EVENT-001 enqueue / error のどれか＝プロダクト判断、(C) resolveAgentRoute 置換で MODEL-001 が重複ルールの SoT 化、(D) registry vs agent-credential-policy の SoT 所有権（現状 parity test で lockstep）。**Phase 1 floor 現状**: EVENT-001（`eec65284c`）＋MEMORY-001（`ac41812a6`）＋MODEL-001（`e5600b952`）の 3 primitive が dormant/flag-OFF/offline-closed。§CC-P1 の残り＝署名付き承認 → boot/battery L1 権限（新 Manifest 権限＝要 rebuild・L1 grant、着手時レポート先頭明示）。
- **2026-07-03**: **Phase 1 P1-2 — MEMORY-001 `memory` layer（namespaced get/put/query）を dormant/flag-OFF で新設**（commit `ac41812a6`、`cc/phase0-fs-exec`＋`claude/work-handoff-2qb1xd` push 済み・署名付き `%G?=G`・CC self `/code-review high` の finder 6 件を反映）。per-skill namespace（現状 per-agent）の薄い記憶層を **FS-001 scoped.fs＋（deferred）bundled sqlite FTS5** の上に。既存 G2 memory（`lib/agent-memory.ts`）を**移行するが今回は dormant/flag-OFF で G2 は live・byte-preserve**（`MEMORY_ENABLED=false`, production 未 import）。純 core（`Date.now`/`Math.random`/`fs`/expo なし、注入 Clock）＋`MemoryStorageAdapter`（in-memory＋JSON-file(FsPort)）。JSON adapter は**毎 read/write/delete/list を `classifyFsAccess`（FS-001 lexical root-jail）で I/O 前に検証**＋`encodeURIComponent` segment で衝突/`/`-escape 防止。**sqlite FTS5＋localhost llama embedding port は interface-conformant skeleton・flag-gated・host 非テスト**（jest に native binding 無＝P1-2 の「sqlite host 不可なら純粋層＋契約テスト」許容どおり、cutover まで index.ts に非 re-export）。`ranking.ts` は **G2 `recallMemoryNotes` の scoring を厳密再現**（`tokenizeForMatch` 共有・tag×2＋token×1・recency tiebreak）、`deriveKey` は **G2 `memoryNoteId` と byte-identical**（djb2 shortHash・**NUL 区切りフィールド**）＝再 remember が移行 record に collapse。`MEMORY_SCHEMA_VERSION=1`（sqlite/native consumer が読む時に初めて lockstep）。embedding は optional・**localhost llama-server のみ・broker 経由（no cloud / no unmediated egress）**、secret は G2 挙動保存（plaintext-at-rest local＋recall block を secret-guard scan）。**self review finder 対応**: (1)**HIGH＝実バグ**: G2 `memoryNoteId` は NUL 区切り（reviewer は space と誤読、当方は NUL-strip 読みで sep を見落とし）→ `deriveKey` を NUL 区切りに修正し byte-identity テストで固定＝**migration idempotency の要**、(2)(3) semantic mode に kind/tags filter＋deterministic recency tiebreak（embedding 無し record の fs 順不定を除去）、(4) `deriveKey===memoryNoteId` 直接テスト追加、(6) root-jail の comment 訂正＋`..` を public API で escape させ guard 発火を実証、(5) equal-createdAt tiebreak は key-asc の意図的 deterministic 選択と明記。offline gate: `pnpm check`(tsc) PASS、full jest **66 suites / 664 tests** PASS（+31 memory、5 suites）、新規 `.sh`/`.js` 無し＝`bash -n`/`node --check` N/A。**実機待ち＝無し**（dormant・純ロジック・host テストで閉じる、EVENT-001 と同様）。**次**: P1-3 MODEL-001（eligibility-first routing）は設計次第で dormant 先行可だが、§CC-P1 は C-1〜C-3 push を進行条件に挙げる＝**C-3 は b-2 gate 待ち**。無人でルーティング判断を焼く MODEL-001 は「秘密含む run は cloud 不可を構造で」の判断面を持つため、着手前に Plan＋要否確認。
- **2026-07-02**: **Phase 1 P1-1 — EVENT-001 `event.queue`（durable at-least-once queue）を dormant/flag-OFF で新設**（commit `eec65284c`、`cc/phase0-fs-exec`＋`claude/work-handoff-2qb1xd` push 済み・署名付き `%G?=G`・CC self `/code-review high` の finder 5件を反映）。schedule/inbound/poller/retry/lease を単一 durable queue に統一する Phase 1 の床の最下層。**`EVENT_QUEUE_ENABLED=false`＝production dispatch 経路から未 import**（strangler・§8.1「未検証の床の上で能力を*有効化*しない」を実装先行で担保）。native alarm 経路（`TerminalSessionService`/`AgentAlarmScheduler`）は **byte-preserve**、`lib/event-queue/wiring.ts` が将来の alarm→enqueue 移行を**記述のみ**（`buildScheduledFireEnqueue`、呼び出しは無し）。core は依存ゼロ（`Date.now`/`Math.random`/`fs`/expo なし＝時刻・id・乱数は注入 port、storage は単一 `QueueStorageAdapter` の後ろに in-memory＋JSON-file(FsPort 注入) 実装、**bundled-sqlite は同 interface の後ろで flag-gated・host 非テスト**＝P1-1 の「sqlite host 不可なら純粋層＋契約テスト」許容どおり）。`EVENT_QUEUE_SCHEMA_VERSION=1`（native/script consumer or sqlite adapter が persisted record を読む時に初めて `PLAN_SPEC_SCHEMA_VERSION` 同様の lockstep が要る旨を types.ts にコメント）。**着手前に Plan サブエージェントで型/境界/移行を設計**（/goal 必須）。**self review finder 修正**: (1) backoff jitter を cap の後に適用し `maxMs` を真の上限化、(2) JSON ファイル名を `encodeURIComponent` 化＝injective で別 id が衝突・誤削除しない、(3) load 時に record shape 検証（malformed を drop＝`stats()` の NaN 汚染防止）、(4) dead-letter 無制限増加に `purgeDead()`、(5) `EnqueueInput.dedupKey` に per-dedupKey at-least-once 契約を明記。offline gate: `pnpm check`(tsc) PASS、full jest **61 suites / 633 tests** PASS（+35 event-queue、11 suites）、新規 `.sh`/`.js` 無し＝`bash -n`/`node --check` N/A。**実機待ち＝無し**（dormant・純ロジック・host テストで閉じる）。**次**: flag-ON の native rewiring（consumer loop owner の設計分岐は flag-ON 手前で要判断）は後続、P1-2 MEMORY-001 へ進める（ただし §CC-P1 は C-1〜C-3 push 済みを進行条件に挙げる＝C-3 は b-2 gate 待ち。EVENT-001 は「実装は flag OFF で先行可」で前倒し）。
- **2026-07-02**: **C-2 status 確定 — (a)(c)(d)＋b-1 は offline-green＋host-test 済み、残 = b-2 のみ（要 security 判断）／C-3 は b-2 parity gate 待ち**。現 HEAD `af8c3dda1`（build run 28589940422 green・asset sha `96b47eed…`/`d1d48d00…`）で確認: C-2 (a) multi-step orchestration＝`plan-executor-orchestration.test.ts` で実 executor＋broker に対し host-lock 済み、(c) Obsidian mirror＝inc1/2 済み、(d) scheduled fire per-fire／unattended-fail-closed＝native（`TerminalSessionService` alarm→unattended 派生→`AgentRuntime.runAgent(unattended)`→executor `--unattended 1`＋trusted args→`AgentAlarmScheduler.scheduleNext` 再武装、STOP-ALL 拒否）＋executor `unattendedPreflightFailure`（trusted-deterministic-local 以外は model IO 前に fail-closed）で実装済み・host-test 済み（`plan-executor.test.ts` の unattended 群）。**b-2 は真の block**: legacy `.sh` は unattended fire 用に web→Codex escalation を bake（`lib/agent-executor.ts:260-272` `if command -v codex …; then codexExecCommand`）＝spawn codex が broker allowlist 外で OpenAI に TLS egress する＝broker「全 egress を mediate」不変の変更。flag-OFF でも ship はこの不変を変えるので /goal §5「判断不能な設計分岐は手前で停止しメモ」に従い **user の security sign-off 待ち**（推奨: flag-OFF＋unattended fail-closed 既定＋専用 `codex.exec` op＋schema v3、詳細は下 b-1 entry の (i)-(vi)）。**C-3（.sh 退役）は正しく b-2 gate 待ち**（今 .sh を退役すると unattended research agent の web→Codex を無音で失う）。
- **2026-07-02**: **C-2 increment b-1 — needsWeb no-URL fail-closed guard を PlanSpec executor に追加（web→Codex ladder の第1スライス、Codex spawn なし）**（commit `4e35b094`、`cc/phase0-fs-exec`＋`claude/work-handoff-2qb1xd` push 済み・署名付き・CC self `/code-review high` finder NONE）。ユーザー承認「Codex path まで含めて設計・実装」を受け、Plan 設計で (b) を 2 スライスに分割: **b-1＝no-URL soft-failure guard（安全・今回）**、**b-2＝`codex.exec` broker op（Codex spawn＝egress hole 含む capability 拡大、要 final 確認）**。b-1: research-collection（needsWeb）agent の結果に primary-source URL が無ければ soft failure＝executor が dispatch 前に `PlanFailure(status:error, handled)` を throw し、sourceless essay を draft/mirror せず、foreground ladder（`runLadderAttempts`）が run-log status で escalate（`.sh` の no-URL guard `lib/agent-executor.ts:246-259` を移植、essay 非永続で strictly stronger fail-closed）。plan に `needsWeb` 追加（`buildAgentPlanSpec` の既存 `promptSignals.needsWeb` から populate）で **`PLAN_SPEC_SCHEMA_VERSION` 1→2 lockstep**（TS+script+asset+`AgentRuntime.CURRENT_PLAN_SPEC_VERSION`）。v1 on-disk plan は native gate で fail-closed→再 materialize で再生成。**Codex/egress/exec/unattended-policy 変更なし・`.sh` byte-preserve**。offline gate: `pnpm check` PASS、full jest 50 suites / **598 tests** PASS、`node --check` script+asset PASS、asset `cmp` PASS。host test: needsWeb+URL無→error/draft無、needsWeb+URL有→draft、parity で guard を両 copy に固定。finder 7観点 REFUTED/NONE。**C-2 残り＝b-2（`codex.exec` broker op）のみ＝要 final 確認**: Plan 設計が挙げた security 判断＝(i) spawn した codex は自前 TLS で OpenAI に egress し broker allowlist 外＝**broker が mediate できない egress hole**（codex を動かす以上不可避）、(ii) 無人で codex escalation を許すか（trusted-local-only 不変の拡大／既定 fail-closed＋native trust arg 推奨）、(iii) codex auth `~/.codex/auth.json` は broker 不関与で codex 自読、(iv) 実行は専用 `codex.exec` broker op（curated allowlist には足さない）、(v) codex child のみ LD_PRELOAD 再付与（node leaf は付けない不変維持）、(vi) 追加で `PLAN_SPEC_SCHEMA_VERSION` v3（codex tool-type）。
- **2026-07-02**: **C-2 increment 4 — `register_source_urls`（source-registry dedup）を PlanSpec executor へ移植**（commit `cfd89d26`、`cc/phase0-fs-exec`＋`claude/work-handoff-2qb1xd` push 済み・署名付き・CC self `/code-review high` の finder 指摘4件を反映）。`save_draft_result` が draft 中の https URL を共有レジストリ TSV（`timestamp\tagentId\ttoolLabel\turl`、url 列で dedup、mkdir mutex）に追記する挙動を移植。**固定パス**（`SHELLY_CONTENT_PROJECT/sources/source-registry.tsv` or `SOURCE_REGISTRY_FILE` override＝ともに `.env` 由来・model 出力は path に不関与）で path-injection なし、URL データは `\t\r\n` 除外＋strip で TSV 行 injection 防止（.sh より堅い）。`writeDraftOutputs` の write 成功後（set -e parity で失敗時は未実行）に best-effort 呼び出し。**finder 修正**: (F1) URL 正規表現が改行を跨ぎ隣接行 URL を連結する bug → 文字クラスに `\t\r\n` 追加（.sh の line-oriented `grep -Eo` 一致）、(F2) `.sh` は起動時に registry dir/file を **無条件 mkdir -p+touch**（`lib/agent-executor.ts:2172-2173`）＝当初の「dir 不在なら no-op」は退行だったので `mkdir -p` に修正、(F3) trailing strip を単一文字 `sed 's/[.,;)]$//'` に一致、(F4) register を write の try 内へ移し bestEffort 失敗時も未実行に。security は clean（finder F5/F6）。**schema/版数変更なし・executor asset byte-identical・`.sh` byte-preserve**。offline gate: `pnpm check` PASS、full jest 50 suites / **595 tests** PASS、`node --check` script+asset PASS、asset `cmp` PASS。host test: 改行区切り URL の非連結＋dedup、fresh project での registry 自動生成。**C-2 残り＝(b) web→Codex ladder のみ**（要人間確認: executor に **Codex/cli model path 新設**＝capability/secret 面拡大の大方針判断、未着手）。
- **2026-07-02**: **C-2 increment 3 — multi-step orchestration の per-step 契約を host テストで固定（Option B、production 変更ゼロ）**（commit `d44b9f12`、`cc/phase0-fs-exec`＋`claude/work-handoff-2qb1xd` push 済み・署名付き）。Plan 設計で **orchestration は Option B（agent-manager が per-step で executor を起動）が既に ~95% 配線済み**と判明: `materializeAgent`（`lib/agent-manager.ts:284-338`）が毎回 per-step PlanSpec を書き native gate 経由で single-plan executor に再ディスパッチ、priorResults は `buildStepPrompt`（`lib/agent-orchestration.ts:99-111`）でプロンプト文字列に畳み込む（schema 不要）、`suppressAction`→`__suppressed__` も round-trip 済み。よって新規 loop 不要＝**契約を offline で証明**。新テスト `__tests__/plan-executor-orchestration.test.ts`: 実 executor＋broker で (1) `__suppressed__` step が draft 保存・通知なし、(2) 次 step の `buildStepPrompt` で運ばれた前 step 結果が broker 送信 request に実際に届く、(3) 最終 draft step のみ通知、を立証。**schema/版数変更なし・executor asset 未変更・`.sh` byte-preserve**。offline gate: `pnpm check` PASS、full jest 50 suites / **593 tests** PASS。**要人間確認（着手前に STOP）**: ① web→Codex ladder（feature b）は executor に **Codex/cli model path 新設**＝capability/secret 面拡大の大方針判断（現状 `modelRequest` は local/gemini/perplexity/cerebras/groq のみ）。② orchestration の production 硬化・flag を multi-step agent に向ける device canary は per-chunk device-verify 後。③ **run-log filename 衝突の実バグ候補**: executor の run-log は `floor(ts/1000).json` で同一秒内 2 step が衝突し得る＝aggregate 集計（`agent-manager.ts` remove-new-logs）と干渉の恐れ（修正は filename に pid/counter 付与、aggregate 側とすり合わせ別増分）。**環境メモ**: ssh-keygen 不在で ssh 署名不可 → GPG 鍵生成で commit 署名（`%G?=G`、GitHub verified ではないが hook の署名 presence check 充足）。commit は `cc/phase0-fs-exec`（review/Codex build 入力）と `claude/work-handoff-2qb1xd`（dev/integration）両方に push。
- **2026-07-02**: **C-2 increment 2 — `__suppressed__` orchestration step の draft 保存を `.sh` parity 化**（commit `672c031b`、`cc/phase0-fs-exec` push 済み・CC self `/code-review high`＝サブエージェント6観点 CONFIRMED CORRECT / NONE）。draft＋Obsidian ミラー書き込みを `writeDraftOutputs(paths, opts, plan, config, roots, bestEffort)` に集約し、terminal `draft`（fatal＝`.sh` の `set -e`）と `__suppressed__`（best-effort＝`.sh` の `save_draft_result 2>/dev/null || true`）の両方から使用。従来 executor は `__suppressed__` で early-return し primary/mirror を書かず `.sh` と乖離していた（`.sh` は次 step が読めるよう draft を保存・承認/通知なし）を修正。best-effort は最初の失敗で sequence 全体を swallow（primary 失敗時は mirror 未試行＝`set -e` 一致）。**schema/版数変更なし**、asset byte-identical、legacy `.sh` 未変更。host test: content-studio `__suppressed__` step が primary＋keyword-routed mirror を書き、承認 request なし・完了通知なし・status success。offline gate: `pnpm check` PASS、full jest 49 suites / **592 tests** PASS、`node --check` script+asset PASS、asset `cmp` PASS。**C-2 残**: (a) multi-step orchestration の step ループ本体（native/agent-manager 側の executor 配線）、(b) web→Codex ladder（needsWeb・最高リスク＝Codex/cli model path 新設、要 Plan 再設計）、`register_source_urls`（source-registry follow-on、現状 JS executor 未実装＝terminal draft でも未移植）。
- **2026-07-02**: **C-2 increment 1 — content-studio Obsidian mirror を PlanSpec executor へ移植（`.sh` parity 第1スライス）**（commit `8cc55414`、review ブランチ `cc/phase0-fs-exec` push 済み・CC self `/code-review high`＝サブエージェント7観点すべて CONFIRMED-OK / NONE）。`save_draft_result`（`lib/agent-executor.ts:786-834`）の content-studio 分岐（`useGlobalOutput=false`）の **keyword-routed Obsidian ミラー**を executor に追加: primary draft の broker `fs.write` 後に、vault 存在時のみ `$OBSIDIAN_VAULT_PATH/<keyword-target>/<rel>` へ**2本目の broker `fs.write`**（root-jailed・同一 `rel`・同一 result file 由来）。`obsidianTargetFor`（bash `case` と同順のキーワードマップ）＋`resolveObsidianMirror`（`[ -n ] && [ -d ]` 相当の vault gate＝unset/empty/不在/非dir は silent skip）を新設。vault 存在時の失敗は `.sh` の `set -e` に合わせ fatal。併せて **topic-folder 乖離を修正**（`SHELLY_AGENT_TOPIC_FOLDER` を obsidian/custom のみ適用、local には付けない＝`.sh` 一致）。**schema/版数変更なし**（`PLAN_SPEC_SCHEMA_VERSION=1` 維持、`.sh` byte-preserve）、executor asset は byte-identical。offline gate: `pnpm check` PASS、full jest 49 suites / **591 tests** PASS、`node --check` script+asset PASS、asset `cmp` PASS。**実機待ち（Codex 監視）**: content-studio canary agent の実 RUN で primary＋Obsidian 両方に draft が出ること、越境ゼロ。**C-2 残**: (a) multi-step orchestration（`__suppressed__` の draft-save 差異＝executor は `:811` で early-return し primary/mirror を書かないが `.sh` は書く＝**次 increment で修正**）、(b) web→Codex ladder、`register_source_urls`（source-registry follow-on）。
- **2026-07-02**: **C-1 Part B host テスト整備 + STOP-ALL kill-switch を PlanSpec 経路に配線**（commit `b6c42e3b`＝旧 `86e146bc`／SHA は署名設定に伴う reset-author で変化・review ブランチ `cc/phase0-fs-exec` push 済み・CC self `/code-review high` APPROVE 相当）。`haltAllAgents` の `.halted` sentinel（`$HOME/.shelly/agents/.halted`）を native `runPlanAgent` と node executor の**両方**でモデル IO 前に照合し、schedule 撤去に加えて in-flight alarm / 直 `am` fire も fail-closed で拒否（従来は JS 起動経路のみ enforce）。host jest: kill-switch 拒否（モデル IO ゼロ・draft ゼロ・skipped log・broker audit 不生成）、完了通知契約（`native-result-notification.json`）、native→executor 起動契約（`linker64 $libDir/node` + `SHELLY_LIB_DIR` + plan 版 gate + leaf node に LD_PRELOAD 非付与 + `.sh` fallback 不可）を offline で固定。halt/unattended skip の重複を `finishSkipped` helper に集約。executor asset は byte-identical 維持、legacy `.sh` 経路は未変更（byte-preserve）。offline gate: `pnpm check` PASS、full jest 49 suites / **589 tests** PASS、`node --check` script+asset PASS、asset `cmp` PASS。**実機待ち（Codex 監視）**: `.halted` 設置中の実 RUN（`am`）拒否を logcat（`AgentRuntime: refused: ... kill-switch`）で確認。**注意**: executor asset sha が変わった（halt check 追加）ため device 検証は本チャンクの build の asset-sha を基準にする（旧 `4abc69c9` は無効）。次: C-2（`.sh` parity 移植、Plan 設計必須）。
- **2026-07-02**: PlanSpec executor の実機 §4 verify（安全コア）を app-uid ハーネスで実施し 8/8 PASS。**実機バグ1件を発見・修正**＝`childEnv` が broker の bionic node に `LD_PRELOAD=libexec_wrapper.so` を渡し node の OpenSSL 設定読込が壊れて broker がクラッシュ→全 broker 操作失敗。`delete env.LD_PRELOAD`（broker は純 node で外部 exec せず wrapper 不要）で修正、実機で LD_PRELOAD 有→クラッシュ/無→成功を立証。fix `694dee87` を review ブランチ `cc/phase0-fs-exec` に push、CC レビュー→work ブランチ ff→本ビルドで override 無し再確認が残ゲート。Part B（実 RUN 統合）と `.sh` parity は未達。
- **2026-07-02**: CC 再レビューで PlanSpec action hardening `984b888f` は APPROVE 相当（BLOCKING/MEDIUM なし）。I2/I3 は CLOSED、申し送り I-b（webhook URL path の audit redaction）は non-blocking hardening として残置。実機 §4 verify はユーザー手動テスト待ち。
- **2026-07-02**: PlanSpec webhook/cli action hardening を `984b888f` で実装。executor-side CLI CRITICAL safety 再計算を追加し、webhook approval の `payloadPath` は basename 表示に縮小。ローカル full Jest 49 suites / 583 tests PASS、asset parity PASS。
- **2026-07-02**: CC 再レビューで PlanSpec webhook/cli parity `dc4a1b62` は APPROVE 相当（BLOCKING/MEDIUM なし）。申し送りとして CLI curated-only parity、executor-side safety 再計算、webhook payloadPath redaction/表示縮小を DEFERRED に明記。
- **2026-07-02**: PlanSpec B-2 parity first slice として webhook/cli action を `dc4a1b62` で移植。webhook は承認後 broker `http.request --approved 1`、cli は承認後 broker `workspace.exec`、unattended は pre-IO fail-closed を維持。残る parity は multi-step / web→Codex ladder / Obsidian mirror / scheduled fire。
- **2026-07-02**: PlanSpec canary の canary 拡大前 hardening を `c1ef1ce1` で実装。scheduled/unattended は native trusted local draft/notify 以外をモデル IO 前に fail-closed、agentId 二重照合・`plan.paths.home` fallback 撤去・preview redaction を追加。残る P0 は実機 §4 verify と `.sh` parity 移植。
- **2026-07-02**: Phase 0 §B PlanSpec executor canary を `aedef141` + F1/F2 fix `8cea7d28` で実装・CC 再レビュー APPROVE 相当として記録。symlink `outputDir` root 拡張と plan.autonomous approval skip は CLOSED。§B 停止条件は未達（実機 §4 verify と `.sh` parity / autonomous-unattended fail-closed が残る）ため P0 残作業として DEFERRED 化。
- **2026-07-01**: Phase 0 FS-001 / EXEC-001 を `cc/phase0-fs-exec` commit `78959cf1` で実装・CC 再レビュー APPROVE 相当・build 1661 実機 app-uid smoke PASS として記録。残る中間 directory TOCTOU は non-blocking P2 hardening として DEFERRED 化。
- **2026-06-23**: ユーザーとの設計対話で「fork-first plugin ecosystem」文化と ③ capability ladder を合意・記録（`### 🔭 Vision` 節）。本家クリーン維持 / 各自フォークで自律エージェント自由構築 / 良機能は PR 採用。機能を skill/agent/script/MCP として足せば公式アプデを無痛で生き延びる、を設計原則に。③a（ローカル ctx fit, commit 0202380）着地。README は最終的に fork 文化を明記（→ sync）。
- **2026-04-14**: 初版作成。v0.1.0 スモークテスト中の発見を整理。コードレビュー / セキュリティ / アーキテクチャ / A11y / 競合 5 エージェントの指摘のうち、出荷ブロッカーではない項目をすべて P1-P3 に振り分け。
- **2026-04-14**: Task 5 スモークテスト時にユーザーから「戻るボタン」「モデル自動検出」「自動セットアップ」の 3 つの追加要望あり → BACK ボタン (P1)、モデル自動検出強化 (P1)、自動 Recommended セットアップ (P2) として登録。
- **2026-04-14**: Task 7 (Ports monitor) スモークテストで bug #27 発覚。`node -e "..."` をペースト + Enter してもコマンドが実行されず、末尾 `"` が残り `^[` が混入。通常タイプ経路は OK。ペースト経路の `\r` 送信欠落が疑わしい。P1 に登録し次リリースで対応。Task 7 自体はスキップして Task 8 に進行。
- **2026-04-14**: Task 8.2 (AI ペイン) スモークテストで bug #28 発覚。Cerebras 応答自体は正常だが、AI ペインの全テキスト (bubble, header, YOU/AI label) が大文字グリフで表示される。原因は Silkscreen フォントが小文字コードポイントを大文字形状で描画する仕様。ターミナルは JetBrains Mono 済だが UI 側は Silkscreen のまま。個別対応ではなく UI 全面一括置換として P1 に登録。bug #23 を統合・拡張。
- **2026-04-14**: Task 8.3 (Browser ペイン) スモークテストで bug #29 / #30 発覚。初回 Add Pane は成功するが 2 回目以降が無反応。原因調査で `AddPaneSheet` の `focusedPaneId` が split 後に stale になっていることを特定。#29 part 1 + part 2 で修正済 (0d7f0b40 / 409b4642)、実機検証は次セッション。
- **2026-04-14**: Phase 5 で bug #36 / #51-#67 を発見、並列 5 agent で原因調査。
- **2026-06-22**: G1（Phase 0 仕上げ）を main にマージ（PR #85）。secret-guard 強制ローカル / reason-log / audit 永続化 / draft one-tap を build 1589 で実機 PASS。残りの security-critical 経路（command-safety cli ブロック・cli in-app confirm / webhook host+preview / 承認 single-use / SNS draft-only / secret-guard の local-LLM end-to-end）は Codex usage limit（6/24 リセット）でブロック中のため P1 必須ゲートとして登録。レートリミット明けに実機検証する。
- **2026-06-22**: G2（Phase 1 永続記憶）を main にマージ（PR #86, build 1591）。memory-write（fact + result digest）/ recall 注入（生成スクリプトに焼き込み確認）/ Memory UI / on-device を実機 PASS。スケジュール fire の自動 result 取り込み・セマンティック recall・per-fire 鮮度・name strip 漏れを P2 として登録。次は G3（スキルレジストリ）。
- **2026-06-22**: G3（Phase 2a スキルレジストリ）を main にマージ（PR #87, build 1594）。蒸留 save ゲート / SKILLS UI / Vault ミラー / success-count / no-cloud-leak に加え、実機テストで判明した日本語 reuse マッチ不発（tokenizer が JP を単語分割できない）を CJK バイグラム tokenizer（`lib/agent-text-match.ts`、memory と共有）で修正し、USE SKILL トグル + レシピ注入を実機 PASS。one-shot save・セマンティックマッチ・スキル編集 UI・半角カナを P2 として登録。次は G4（Layer-2 スコアリングルーター）。
- **2026-06-22**: G4（Phase 2b Layer-2 スコアリングルーター）を main にマージ（PR #88）。`lib/agent-router-scoring.ts` で auto agent をオフライン採点（category 親和性 + reasoning + search + on-device ボーナス）、Scores/confidence/候補を reason-log に記録。実機テストで2点修正: ①スコアラーが走るよう `tool:'auto'` を配線（NL パーサが具体ツールを先に確定していた）②「ニュース要約」が research → 有料 Perplexity に誤ルート → news/最新を research から除外。実機で transform→Local（on-device-first）+ Scores 行 + Why: Layer-2 scorer を立証。クラウドキー欠如フォールバックを P1、Qwen 分類・キーワード重複を P2 登録。次は G5（inbound ゲートウェイ）。
- **2026-06-22**: G5（Phase 3 Telegram inbound ゲートウェイ）を main にマージ（PR #89, build 1600）。`lib/telegram-inbound.ts`（純粋・13 テスト）で単一 authz チョークポイント + サニタイズ + offset replay 防止、poller は agent を作成/実行せず確認カードを enqueue するのみ（inbound は local より厳密に狭い）。セキュリティレビュー Blocker/High なし、M1 hot-loop フロア / M2 二重poller ガード / L1 通知本文除去を対応。**ユーザーが Telegram 非利用のためライブ end-to-end は未実機検証**（opt-in・既定 OFF で休眠、実害なし）。別 inbound チャネル検討・webhook・reply-back を後回し。次は G6（マルチステップ orchestration・最重）。
- **2026-04-15**: Wave A/B/C/D/E で #27 / #28 / #36 / #51 / #52 / #53 / #54 / #55 / #56 / #57 / #58 / #59 / #60 / #61 / #62 / #63 / #64 / #65 / #66 / #67 を一括修正。
- **2026-04-15**: DEFERRED.md 再構成 — 先頭に「🟢 現状サマリ」「🟡 一段落後チェックリスト」を追加、各 bug にステータスマーク。
- **2026-04-15**: Phase 6-A 継続実機検証で #68 / #69 / #70 を特定・コード修正済 (未ビルド)。Test 5-1 Tab ✅ / Test 5-2 ↑ ✅ (履歴空時の無反応で一時誤診、後に正常動作確認)。#73 (repo パス正規化) / #74 (空履歴 ↑ UX) を登録。
- **2026-04-16**: v0.1.0 リリース前最終スイープ。Session A/B/C 並列実行で bug #68/#69/#70/#73/#74/#76/#91/#92/#93/#94/#95/#97 を修正。44 orphan files (~300 KB) + chelly/ + components/chat/ + use-ai-dispatch.ts を削除。README を 3 エージェント並列レビュー + 校正 + 校正で磨き上げ。外部 4 LLM (Claude/Perplexity/GPT/Gemini) のレビューを受けて権限説明独立節追加、"only" hedge 全箇所適用、paste エッジケース 3 件 + Play Store SAF を P3 登録、Zustand ストア一覧を CLAUDE.md に図示。
- **2026-04-16**: v0.1.0 Wave L 実機検証セッション。Codex CLI を動かすために Alpine rootfs + proot wrapper を導入したが実機で複数の根本問題が顕在化。**bug #91** (ペースト改行分割、P0)、**bug #92** (/sdcard noexec/read 拒否、P0)、**bug #93** (`bash` コマンドが PATH 外、P1)、**bug #94** (ペースト経路設計がバラバラで同種バグが繰り返し発生、P0 調査)、**bug #95** (Wave L の codex.js sed patch が post-install 内で走らない、P1) を登録。bug #76 を Wave L 検証結果で更新。本日 v0.1.0 を出すのは **bug #91 を根本修正してから** という方針に変更。codex は v0.1.1 送り (claude + gemini の 2 本で v0.1.0 を出荷予定)。
- **2026-04-21**: bug #117 Path C-bis **end-to-end 成立** ✅。Windows PC + WSL2 Ubuntu 24.04 + musl.cc `aarch64-linux-musl-gcc` で musl v1.2.4 を `src/network/resolvconf.c` patch 後に cross-build (633 KB stripped)。Termux 実機で `./ld-musl ./claude --print "reply with OK"` が `OK` を api.anthropic.com から取得。世界初「Android ネイティブで最新 Claude Code (2.1.116) 動作」実機確認。次は Shelly CI への取り込み (musl build step + LibExtractor + HomeInitializer BASHRC_VERSION 43) で v0.1.1 目玉機能化。
- **2026-05-13**: v119 実機で bare `claude` native route が TUI まで到達する一方、`/login` 後の trust/onboarding prompt で Bun SEA が exit 139。v120 で `~/.claude.json` HOME trust seed と `shelly-doctor` 診断を追加。`SHELLY_AUTO_UPDATE_CLIS=0` は v101 の foreground TUI 汚染対策として維持し、auto-update 再有効化は P2 に defer。
- **2026-05-20**: Claude Code 2.1.143+ Bash tool 追従で、内部 subprocess 実装追跡だけでは更新時に再発しやすいことを確認。`sdk-tools.d.ts` snapshot + schema diff + behavior smoke + breaking version gate を P1 として登録。
- **2026-05-21**: Claude Code Bash tool `Exit code 1` 追跡で 7 ビルドを試したが未解決。証明済みの CI marker / exec-wrapper null-deref hardening のみ main に残し、未検証の relay / launcher / stack-frame churn は deferred 化。
- **2026-06-02**: Codex Agent Chat UI 設計を追加。V1 は Shelly 本体の pane-native chat + Type-less など外部入力ツールからの text input に限定し、Galaxy Watch / Shelly-owned STT は P3 deferred。
- **2026-06-09**: Scouter widget Stage 1 (live rate-limit override + 60s heartbeat + render-time footer + LiteLLM cost, commit `2f06d63b`) を push。Stage 2 (見た目オーバーホール: Chronometer / Spannable ゲージ閾値色 / 状態色分け / used·left 明示) を設計完了・P1 登録 (spec: 2026-06-09-scouter-widget-stage2-visual-overhaul.md)。Stage 1 実機検証 PASS が着手ゲート。RemoteViews の ProgressBar 動的 tint が API24–30 で不可と判明 → ゲージは Spannable ASCII で実装する判断。
- **2026-06-10 (v6.0.0 後)**: v6.0.0 を実機 (USB scrcpy) で確認中、Agent Chat ペインの不具合3件を観察・P1/P2 登録 — #3 セッションタブ per-workspace 集約 (要design判断), #2 返信プロンプト一瞬重複 (楽観表示フリッカ), #1 キーボード隠せない (一過性, BG化で回復)。セッション検出/バインド自体は動作。次は Agent Chat に絞った focused セッションで対応。
- **2026-06-10**: Claude Code オンデバイス実装の経緯を 3 エージェント並列調査 (リポジトリ履歴 / Android OSS 検証 / CC アーキ + Codex 連携)。「ネイティブ断念」の正体は Bun SEA 直接実行の断念 (v29-v59) で、CC 自体は extracted Node 経路 (v67+) で稼働中と確認。musl 矛盾を ferrum install.sh + 公式 docs 実取得で解消 (glibc 方式が実証済、musl も C++ ランタイム要・ただし軽量)。パッチ済バイナリ PoC (P2) と Bash tool exit 1 観測基盤 (既存 P1 の次の一手) を spec 化・DEFERRED 登録。実装は未着手。spec: 2026-06-10-claude-code-on-device-investigation / -claude-patched-binary-poc-plan / -bash-tool-exit1-observability-plan。
- **2026-06-10**: Scouter widget Stage 1+2 を実機 (scrcpy) 検証しながら一気に完遂。通知カテゴリ別チャンネル (heads-up) / 本文フル表示 / 5セル四角ゲージ (緑→critical 全赤) / updater ハング根治 / 相対時刻 / README 反映まで実装・push。残ポリッシュ (git branch / error 詳細 / ctx ゲージ) と既知バグ 2件 (Updates モーダル開閉のレイアウト崩れ / `fetchWithTimeout` end-to-end ハードニング) を P2 登録。v6.0.0 リリース候補。
- **2026-06-19**: Terminal pane の wallpaper 透過が native/GL 描画面のグレー化回帰を誘発したため、当面 opaque black に固定。再有効化条件を P3 として登録。
- **2026-06-24**: N1 着地（backend 105fda3 前の eea8ec3 + UI 105fda3）。自律クラウド opt-in＝補完専用 backend(Gemini/Perplexity)は「キーが LLM/シェルに渡らない stateless completion」なので、ユーザー informed-consent ありで自律 Web に解錠。設計対話でユーザーが「429=API側の自動停止をトリガーに切替/停止、無料/有料の線引きは Shelly が知らなくて良い」と整理。settings(consent + onExhaustion escalate/stop) → .env → ladderEnvFromDisk(アンカー =1 で fail-closed) → resolveEscalationLadder + generateRunScript。secret-guard 常時ローカル・cli/webhook 手動・Codex env スクラブ・非Web不拡大を維持、セキュリティレビュー APPROVE。**North Star の残解錠コードは全着地**、残りは実機検証(quota待ち)＋スケジュール完全無人化 follow-up。
- **2026-06-24**: N3 着地（commit 8fb8926）。orchestration の各ステップを共有 `runLadderAttempts` でラダーに通し、ステップ毎の指示で昇格（収集→Gemini grounded→Codex、要約→on-device）。単発 @agent パスは同ヘルパーに委譲して挙動保存、レビュー APPROVE・全 390 テスト緑。N2 着地（commit b08a608）＝自律エージェントのみ Vault 保存を自動承認（cli/webhook は手動・secret-guard 維持）。**North Star の残解錠は N1（自律クラウド opt-in）のみ**＝「自律=local→Codex のみ・api-key fail-closed」を意図的に緩める変更なので実装前にユーザーと設計を詰める。
- **2026-06-24**: N4 着手（quota 非依存・North Star 直結）。(a) 空スラグ修正＝CJK のみのエージェント名が `2026-06-24-.md` になるバグ（slug が `[^a-z0-9]` strip で空）を CJK 保持＋id fallback で修正、(b) dead field だった `outputTemplate` を保存パスに配線（`{date}/{slug}/{time}` プレースホルダ、日付フォルダ `/` 対応、`..`/絶対パス除去、Obsidian ミラーも同名）、(c) 複数曜日 cron（`0 8 * * 1,5` = 月/金）を TS+Kotlin 両パーサに追加（従来は単一 dow のみで未発火）。commit fa10617 / c80bb04、全 387 テスト緑、レビュー APPROVE。実機検証は新ビルドで（保存系は quota 非依存で確認可）。
- **2026-06-24**: ニュース収集エージェントの「偽成功」を切り分け→真因は**ルーティング**（収集が Web 非対応 local LLM に振られ空テンプレ幻覚）と確定。`needsWeb`（収集動詞＋鮮度語）routing を実装し非Web backend 除外＋`Gemini(grounded)→Codex`/学術`Perplexity`/自律`Codexのみ`に（commit 203428c, 全376テスト緑, レビュー APPROVE）。実機 end-to-end は**両 web backend の quota 枯渇（Gemini free-tier `limit:0` on gemini-2.0-flash / Codex usage limit リセット 6/24 23:51）でブロック**→「Web-mandatory routing 検証待ち」エントリに手順同梱で P1 登録。端末ネット OK・Codex sandbox=danger-full-access・Gemini キー疎通(403→429)は確認済み。
- **2026-06-19**: Secretary MVP (Phase 0) 着手時、ユーザーから「ウィジェットからもいける導線」提案。既存 `ScouterWidgetProvider.kt` (home-screen AppWidget, 2026-06-10 実機 PASS) が tap PendingIntent / deep-link / 承認ピル配線を既に持つと確認。trigger (deep-link 1本) + status (snapshot 2フィールド) は安価な fast-follow として P2 登録。スケジュール承認はウィジェットに置かず通知側 (B5, run-id 束縛・単回・期限付き) に集約と判断。コアループ着地後に着手。

---

## 管理ルール (自分への覚書)

- このファイルを編集したらコミット必須 (`docs(deferred): ...`)
- README.md / CHANGELOG.md / MEMORY.md の更新が必要なものは `→ sync:` で明記
- リリース前に P0 を空にすること
- 新セッションで Shelly を触るときは **このファイルを必ず読む**
