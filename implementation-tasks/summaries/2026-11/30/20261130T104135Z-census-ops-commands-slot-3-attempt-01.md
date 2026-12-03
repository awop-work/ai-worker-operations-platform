# census-ops-commands 実行Summary

- Task: census-ops-commands
- Worker: slot-3
- Attempt: 2c10429f-3a8e-45ee-813d-ff20d80baea0
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-11-30T10:41:35.497Z

## 実行結果

5745daea の6コマンドを静的に照合し、実行環境とプロセス動作の差を確認した。全入力と検証分岐の網羅的な同値性は確認できていない。

## 変更Path

- なし

## 検証

- git show / git ls-tree at 5745daea: 対象ソースを読み取り専用で確認。テストは契約に従い実行していない。

## Findings

- 報告（未検証）: 共通: package.json:12–18 は6コマンドを Rust の scripts/awop-ops に接続し、tools/awop-ops/src/main.rs:10–18 が振り分ける。
- 報告（未検証）: local:configure: scripts/local/setup-local-environment.ts:850–958 と tools/awop-ops/src/local/setup.rs:186–221、local/mod.rs:14–27。双方はカレントディレクトリを workspace としてローカル設定を作成・検証する。Rust は configure と https の書き込みを workspace ディレクトリのロックで直列化するが、旧 TS の CLI にはそのロックがない。
- 報告（未検証）: local:https: scripts/local/configure-local-https.ts:15–36,100–143,191–200 と tools/awop-ops/src/local/https.rs:52–130,179–188,230–262。双方は引数なしまたは証明書・鍵の2引数を受け、証明書を検証して origin と HTTPS 設定を更新する。旧 TS は Node の crypto を使う一方、Rust は外部 openssl コマンドを起動するため、openssl が利用できない環境では Rust は証明書検証に失敗する。
- 報告（未検証）: local:web: scripts/local/start-local-web.ts:17–30,42–66,78–84 と tools/awop-ops/src/local/https.rs:132–176。双方は固定ホスト・ポートで Next.js を起動する。旧 TS は自身の Node 実行ファイルで子プロセスを起動しシグナルを転送する一方、Rust は npm_node_execpath または PATH の node を使って exec で置き換える。また HTTPS 設定時は Rust も外部 openssl が必要。
- 報告（未検証）: check:decision-mapping: implementation-tasks/13-decisions/check-decision-mapping.ts:12–38 と tools/awop-ops/src/traceability/mapping.rs:2–5,22、traceability/mod.rs:107–117。旧 TS はスクリプトの位置から repository root を探すが、Rust はカレントディレクトリから祖先を探索する。対象 repository の外から直接実行すると Rust は root を特定できない。
- 報告（未検証）: check:open-decisions: implementation-tasks/13-decisions/check-open-decisions.ts:16–46 と tools/awop-ops/src/traceability/open.rs:49–52,75、traceability/mod.rs:107–117。同じ root 探索の差がある。両者は open-decisions、決定要件、実行順、area README と ticket を入力とする。
- 報告（未検証）: check:traceability: implementation-tasks/13-decisions/check-traceability.ts:408–441,459–461 と tools/awop-ops/src/traceability/registry.rs:370–404、traceability/mod.rs:107–117、effort.rs、dependency.rs、cases.rs。同じ root 探索の差がある。双方は traceability、要件、ticket、依存関係と工数を検証する。

## Follow-up

- 6コマンドの全検証条件とエラー時の副作用まで同値性を確定するには、各 TS 関数と Rust の対応分岐をさらに精査する必要がある。
