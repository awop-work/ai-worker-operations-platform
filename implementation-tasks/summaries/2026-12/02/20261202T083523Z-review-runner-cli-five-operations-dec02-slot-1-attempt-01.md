# review-runner-cli-five-operations-dec02 実行Summary

- Task: review-runner-cli-five-operations-dec02
- Worker: slot-1
- Attempt: 83f1138f-8404-4ad4-b5bb-d3d82d3a16ec
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T08:35:23.751Z

## 実行結果

旧Runner 84ab9b8の公開クライアントとRust Runner f25d5bcの対応を確認した。常駐セッションの5操作は既存の2,380条件に含まれる。一時接続、実HTTPリダイレクト、タイムアウトなどはその比較から対応を証明できない。

## 変更Path

- なし

## 検証

- 固定版のソースと比較記録を読み取り、TSVの操作・セッション別の行を確認: 試験は再実行していない。固定版の旧cli-task-transport.tsとRust cli_task_read.rsをGitオブジェクトから確認した。比較記録はローカル試験用HTTP関数を使用し、実資格ストア・VPS・DBを含まない。
- runner-task-http-responses.tsv の操作別照合: 各操作は安定418条件、資格取得中の交代29条件、応答直前の交代29条件。安定時の合計2,090条件では送信回数、両者が送信した要求本文、戻り値またはエラー分類が一致した。交代時の合計290条件には既報の差がある。
- 公開操作と固定版・比較行の対応: 一覧: 旧src/runtime/cli-task-transport.ts:653 read → Rust crates/awop-runner/src/transport/cli_task_read.rs:218 read、TSVのlist行182–271。受領: 旧:607 claimのRECEIVE → Rust:293 claimのReceive、receive行272–361。再開: 同claimのRESUME → Rust claimのResume、resume行362–451。判断回答: 旧:679 answer → Rust:340 answer、answer行2–91。リポジトリ紐付け解決: 旧:633 resolveProjectBinding → Rust:257 resolve_project_binding、binding行92–181。各操作の結果は上記2,380条件の内訳に含まれる。
- 既報の差と比較対象外の確認: runner-task-http-responses.mdによると、資格取得中のセッション交代145条件では旧版のみ1回送信し、Rustは送信前に検出する。応答直前の交代145条件では、旧版はHTTPエラーや不正応答を先に返す場合があり、Rustは応答処理前に交代を報告する。これは既出の差である。
- 公開機能の未照合部分の特定: 旧src/runtime/cli-task-transport.ts:410–469はセッション未指定時に一時セッションを生成し、session/connectの応答ID・世代・スキーマを確認する。この経路は2,380条件に含まれず、Rust側の対応経路と接続成功・拒否・不正応答・接続後の登録変更を別途照合する必要がある。同:364–407の通信タイムアウト・中断・通信例外、登録状態や資格取得の失敗、入力検証と要求IDの不一致も、HTTP応答マトリクスだけでは網羅を証明できない。固定版同士の対応入力と送信回数・結果を個別に照合する必要がある。
- 関連記録の範囲確認: runner-route-wiring.mdの6入口の受付・委譲やrunner-workflow-command-handover.mdの命令30組は、この5操作の通信後に業務処理やAI CLI実行が完了した証拠ではない。source-behavior-index.tsv:758も本ソースを部分照合と記録している。

## Findings

- 報告（未検証）: 固定版ソースから確認した差: 旧版が標準のglobal fetchを使い、タスク操作先が有効なリダイレクトを返す場合、旧src/runtime/cli-task-transport.ts:321,376–396はredirect指定なしでfetchを呼ぶため、標準の追従動作が適用される。一方、Rustのcrates/awop-runner/src/transport/cli_task_read.rs:153–165はRedirects::Rejectを指定し、同版transport/http.rs:107–124はリダイレクトをエラーにする。例えば307への追従先が有効な結果を返す条件では、旧版は追従先へ要求を送って結果を処理し得るが、RustはUnavailableとなる。既存TSVの300–399行は試験用関数が直接返した応答の比較であり、実際のリダイレクト追従は確認していない。実HTTPでの再現は未実施。

## Follow-up

- なし
