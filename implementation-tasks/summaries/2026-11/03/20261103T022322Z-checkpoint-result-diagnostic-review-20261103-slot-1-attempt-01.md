# checkpoint-result-diagnostic-review-20261103 実行Summary

- Task: checkpoint-result-diagnostic-review-20261103
- Worker: slot-1
- Attempt: 4a23a54c-d87c-4760-8fed-fc5d7dac3b0c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T02:23:22.555Z

## 実行結果

候補の2ファイルをlive sourceと比較した。Resultの受理・拒否、認可、replayの経路に明確な回帰は見つからなかった。一方、checkpoint診断コードは注入されたcauseから依然として出力できる。DB・IPCを使う検証とHTTP status mappingは確認できていない。

## 変更Path

- なし

## 検証

- 候補とlive sourceのtask-transport.tsおよびawop-04-13-result-continuation.test.tsをdiffで比較: 完了。テストやDB接続は依頼の制約に従い実行していない。候補のtypecheckと40件のlocal testの成功は契約に記載された結果であり、独立には確認していない。
- 既存unit test、DB integration test、checkpoint receipt parser、関連要件を静的に確認: 既存DB testは不正receipt時のResult、Safety Queue、checkpoint metadata、Leaseのrollbackと、正常受理・exact replay・変更replayの拒否を検証する構成。候補では未実行。

## Findings

- 報告（未検証）: 診断のなりすまし余地: 候補のsrc/control-server/runner-transport/task-transport.ts:348は、workflow continuationエラーのown data propertyであるcause.codeを許可リストからcauseCodeへ転記する。このリストにはRUNNER_TASK_CHECKPOINT_RECEIPT_INVALIDも含まれるため、注入エラーにworkflow continuation codeと当該cause.codeを設定すると、実際のreceipt解析を経ずにcheckpointコードを診断へ出力できる。これはlive sourceにも存在する経路であり、新規回帰ではない。failureCodeの由来だけでなくcauseCodeも保護対象なら、同コードをcause側でも除外し、注入ケースをテストすることを提案する。
- 報告（未検証）: 確認した挙動: resultSummaryの3呼び出しは、正常値を従来どおり使用し、不正receiptでは通常のResult transactionを中断、waiting safe-stop認可を拒否、exact replay判定をfalseにする。safe-stop形状を満たさないpayloadでは従来どおりreceiptを解析しない。parserはreceiptを検証し、独立した不変スナップショットを返す。
- 報告（未検証）: transaction内のflagは実際にreceipt解析が失敗した後だけ設定され、callback再実行時にはリセットされる。通常の例外伝播では、外部エラーのmessageやcodeだけでRESULT_SUMMARYのcheckpoint failureCodeを偽装できない。ただし、解析失敗後にtransaction自体が別のエラーを返す場合もflagが優先されるため、rollback失敗などのエラーが診断上隠れる可能性は静的に残る。実際のPrisma・DB挙動は未検証。
- 報告（未検証）: unit testの追加分は直接注入されたcheckpoint code・messageとmetadata getterを確認するが、実際の不正receiptでtransaction callbackを通すケース、causeCode経由の注入、rollback失敗の識別は確認していない。既存DB integration testの対象はtests/integration/awop-04-13-result-continuation.test.ts:619付近。
- 報告（未検証）: 不正receiptの通常Result経路は引き続きTASK_TRANSPORT_INGRESS_REJECTEDになる。HTTP status mappingと実IPCでの応答は宣言された読取範囲と実行制約の下では確認できず、DB上のrollback・競合・replayも候補について実証できていない。

## Follow-up

- 専用Test DBで既存のresult-continuation integration testを候補に対して実行し、rollbackとreplayを確認する。
- checkpointコードのcauseCode経由の注入を防ぐか判断し、必要なら回帰テストを追加する。
- HTTP status mappingとIPC応答の確認が必要なら、その関連ファイルの読取範囲と安全な検証環境を指定する。
