# migration-source-verdict-030 実行Summary

- Task: migration-source-verdict-030
- Worker: slot-2
- Attempt: a57fd053-c7f9-41d1-8035-8904adf5fa50
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:53:35.452Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを読み取り専用で調査した。15ファイルすべてについて対応候補を特定したが、各責務と失敗時の副作用を網羅的に照合するには証拠が不足するため、判定を保留する。通常起動への接続も一部のみ確認した。

## 変更Path

- なし

## 検証

- git cat-file -e 26d9455^{commit} && git cat-file -e 81a55d6^{commit}: 両固定版のコミットが存在することを確認。Git は一時キャッシュを作成できない警告を出したが、コマンドは完了した。
- git show、git grep、git ls-tree による固定版ソースの調査: 旧ファイルの主要な入口と配布版の対応候補・一部呼出元を確認。全分岐と失敗時の副作用の照合は未完了。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/request/reapproval-operation-contract.ts:24 | 配布:crates/awop-control-plane/src/request_contract_reapproval.rs:47 | 旧は再承認のエラー、入力、状態・イベント・監査のポートを定義する。Rust に再承認エラーと入力があるが、エラー分類と各ポートの失敗時の扱いの対応には呼出元を含む照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/request/reapproval-persistence.ts:82 | 配布:crates/awop-control-plane/src/request_contract_reapproval.rs:72 | 旧はイベント識別子・digest、旧版確認、バージョン追記を扱う。Rust の prepare と replay が候補だが、監査・重複・競合時の永続化副作用の同等性は未確認。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/request/reapproval.ts:216 | 配布:crates/awop-control-plane/src/request_contract_reapproval.rs:65 | 旧はトランザクション内で再承認版、状態、対象タスクと待機イベントを組み立てる。Rust の prepare は request_specification_change.rs:75 から呼ばれるが、全イベント・監査と失敗時ロールバックの照合が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/request/request-api.ts:489 | 配布:crates/awop-control-plane/src/browser_requests.rs:620 | 旧の Request API に対し Rust は browser routes と関連 mutation を持ち、http.rs:181 からルーターへ接続される。作成・読取・遷移・承認・会話など全操作と失敗分岐の対応は未確認。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/request/request-conversation-history.ts:62 | 配布:crates/awop-control-plane/src/request_conversation_read.rs:249 | 旧は保存メッセージと適用済み Runner 応答を投影・整列する。Rust に applied_replies と order_history があるが、停止理由の表示、識別子、同時刻の順序の完全一致には比較が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/request/request-conversation-store-contract.ts:34 | 配布:crates/awop-control-plane/src/request_conversation_read.rs:121、crates/awop-control-plane/src/request_conversation_write.rs | 旧は操作ストアの binding、reservation、失敗分類と安定 JSON を定義する。Rust の保存 command 読取・書込が候補だが、予約の冪等性と identity／binding 競合の結果を確認する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/request/request-intake-context.ts:46 | 配布:crates/awop-control-plane/src/request_conversation_intake.rs:8 | 旧は Request、会話、質問、draft、許可 repository、generation、map と evidence を集め、バージョン別 context を作る。Rust の intake read は request_conversation_write.rs:166 などから呼ばれるが、旧バージョン分岐を含む出力同等性は未確認。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/request/request-intake-map-evidence.ts:13 | 配布:crates/awop-control-plane/src/request_impact_snapshot.rs:256 | evidence 読取の Rust 候補は request_conversation_intake.rs:22 から呼ばれる。対象の絞り込み、機密除外、件数制限とエラー時の扱いを旧実装と照合する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/request/request-intake-repository-maps.ts:17 | 配布:crates/awop-control-plane/src/request_impact_snapshot.rs:147 | repository map 読取の Rust 候補は request_conversation_intake.rs:21 から呼ばれる。map の状態、非公開パス・テキストの除外、上限と取得失敗時の結果は未照合。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/request/request-intake-result-ingress.ts:73 | 配布:crates/awop-control-plane/src/request_conversation_write.rs:166 | 旧は結果適用前の権限・現在 snapshot の再確認と質問・draft・version 更新を扱う。Rust に snapshot 正規化があるが、STALE／認可拒否時にどの変更や監査が残るかを入口から transaction 終了まで確認する必要がある。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/request/request-plan-control.ts:1020 | 配布:crates/awop-control-plane/src/request_plan_revision.rs:60、crates/awop-control-plane/src/request_conversation_write.rs | 旧は計画操作・Runner 会話を統括する。Rust に計画改訂と会話書込の候補があるが、各操作、Runner 待機、認可失効、stale result の分岐と通常起動経路の照合が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/request/request-plan-errors.ts:1 | 配布:crates/awop-control-plane/src/request_plan_revision.rs:214 | 旧は認可拒否、Runner 待機、stale、重複、競合などの失敗コードと識別を定義する。Rust の control 応答が候補だが、コード・HTTP 応答と失敗時の副作用の対応は未確認。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/request/request-production-composition.ts:566 | 配布:crates/awop-control-plane/src/http.rs:181 | 旧は DB、認可、Runner、計画、競合処理を本番用に組み立てる。Rust は browser_requests routes を HTTP ルーターに接続するが、旧の全依存関係と Runner 結果受信経路の本番接続は未確認。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/request/request-state.ts:73 | 配布:crates/awop-control-plane/src/requests.rs:21 | 旧は許可遷移と clarifying gate を定義する。Rust の transition は request_mutations.rs:200 から呼ばれるが、全状態・actor・未解決質問の遷移表と拒否結果の比較が必要。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/request/saved-specification-impact.ts:80 | 配布:crates/awop-control-plane/src/request_impact_read.rs:134 | 旧は権限・generation・許可 repository・map／evidence snapshot を使い保存済み分析を検証する。Rust の read_saved は snapshot を再取得するが、digest の正規化、旧データ、stale／unavailable の全分岐と呼出元の確認が必要。

## Follow-up

- 各保留項目について固定版の関数本体、呼出元、transaction の commit／rollback とエラー分岐を継続して照合する。
