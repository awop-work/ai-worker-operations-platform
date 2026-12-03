# rust-cp-runtime-cutover-differences 実行Summary

- Task: rust-cp-runtime-cutover-differences
- Worker: slot-2
- Attempt: 1b31525d-6fe6-4543-932d-02e8a99b1876
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:33:29.709Z

## 実行結果

指定コミット 81a55d666c0e65ed38a42e63d2a3379bce7da1df の一部を静的に照合したが、Rust に欠けると確認できる、通常の TS runtime から到達可能な機能は特定できなかった。97 HTTP 操作とジョブ実行経路の照合は未完了。

## 変更Path

- なし

## 検証

- git rev-parse 81a55d6; git show/git grep/git ls-tree at 81a55d6: コミット済みオブジェクトを読み取り専用で確認。サービス呼び出し、テストデータ作成、実行時再現は行っていない。

## Findings

- 報告（未検証）: 観察: TS の通常起動は src/instrumentation.ts:436-459 から runtime owner を開始し、src/auth/server-runtime-owner.ts:643-711 で remote cancel、設定済み safety queue、automatic analysis、workflow continuation を開始する。Rust の crates/awop-control-plane/src/main.rs:107-112, 281-339 は service モードで analysis、safety、lease expiry、workflow recovery を起動し、Artifact storage が構成されている場合は recovery も起動する。これらの起動経路を確認したが、各ワーカーの処理同等性は検証していない。
- 報告（未検証）: 観察: package.json:12, 18 の TS dev/start と Rust main.rs:37-57 の serve/local-preview を確認した。Rust local-preview の複数ワーカーは明示的な環境設定が必要であり、TS の起動条件との差の全容は未確認。
- 報告（未検証）: 観察: TS queue の dispatchNext と fair scheduler は src/control-server/task-assignment/queue/queue-repository.ts:812, 1120-1241 に存在する。Rust の fair_project_selection は crates/awop-control-plane/src/assignment.rs:128-179 に存在するが、同関数の production 呼び出しは確認できなかった。TS dispatchNext が通常 runtime から到達可能かも確認できていないため、機能欠落とは判定しない。
- 報告（未検証）: 観察: Rust HTTP の合成入口は crates/awop-control-plane/src/http.rs:151-197 で、未接続の既知操作に対する fallback は同ファイル:94-127 にある。ただし operation inventory や fallback の存在だけでは個々の TS 機能の欠落を示せない。97 操作の個別照合は未実施。
- 報告（未検証）: 観察: コミット済み deployment/staging/systemd/awop-control-plane.service:20 は Rust ではなく Next.js を起動する。実際にデプロイされた構成はローカルソースのみでは確認できず、Rust --serve を比較対象と仮定した。
- 報告（未検証）: 未確認: backup の定期起動について、Rust の crates/awop-control-plane/src/backup_schedule.rs:13-21 に実行関数が存在することは確認したが、TS の通常 runtime から対応機能が到達可能である証拠は得ていない。

## Follow-up

- TS の dispatchNext の呼び出し元と、Rust service の対応するジョブ選択・実行経路を追跡する。
- 97 HTTP 操作について TS route から実装、Rust router から handler と永続化までを順に照合する。
- 実際に対象とする Rust デプロイの起動構成を、許可されたローカルのコミット済み証拠で特定する。
