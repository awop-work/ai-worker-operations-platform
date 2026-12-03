# review-finalizer-wire-dec03g 実行Summary

- Task: review-finalizer-wire-dec03g
- Worker: slot-3
- Attempt: ab585dea-180e-42f5-aa93-6249e09a3998
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T18:00:19.561Z

## 実行結果

指定範囲の静的照合では、手動Finalizerの取得経路と旧開始契約を確認した。RustのPOST実装と旧開始の実行先は指定読取範囲外のため、開始の成功・拒否・副作用の同等性は判定できない。

## 変更Path

- なし

## 検証

- git show 26d9455:<指定された旧3ファイル>、git show 81a55d6:crates/awop-control-plane/src/browser_finalizer_read.rs: 静的に照合した。Gitは一時キャッシュを作成できない警告を出したが、対象ファイルは取得できた。
- 指定された移植資料3ファイルの読み取り: 既存の比較条件とその対象範囲を確認した。DB接続、製品実行、テストは行っていない。

## Findings

- 報告（未検証）: 観測・GET入口: 旧route-implementation.tsのauthorizeTask（282行）とhandleGet（440行）は認証、TASK_EXECUTE認可、Taskの担当者照合後にreadを呼び、検証済みviewを200で返す。Rustのbrowser_finalizer_read.rsのread・authorize_task（138、172行）は同じ操作の認可と担当者照合を経てviewを200で返し、担当者不一致は403、認証なしは404、応答はno-storeとなる。認証・認可の内部実装全体は指定範囲外である。
- 報告（未検証）: 観測・GETの状態: 旧finalizer-active-execution-read.tsのbrowserView（684行）とRust browser_finalizer_read.rsのread_view（198行）は、Task状態、ACTIVE Snapshot、Repository、Executionと復元世代、RunnerとBinding、Checkpointを基に操作可否を組み立てる。旧stepFromCommandRow（353行）とRust step（377行以降）は未投入、進行中、安全停止、検証済み成功、結果不明の状態を投影する。全データ条件での応答同等性は実測していない。
- 報告（未検証）: 観測・旧POST契約: route-implementation.tsのparseRequest（181行）とhandlePost（362行）はCSRFを確認し、Browser入力のoperationとexpectedVersionをstartに渡す。finalizer-browser-contract.tsのdecideFinalizerBrowserStart（325行）は版不一致、操作不可、進行中、順序違反、安全停止を拒否する。旧routeにはcommandInputとoperationIdを受ける別のlegacy実行経路もある。Rustの対象ファイルはroutes（33行）でPOSTをstart::handleへ接続していることまで確認できる。
- 報告（未検証）: 観測・副作用の限界: 旧POSTはstartまたはexecuteを呼び、Rustはstart::handleへ委譲するが、それらの実行先は指定範囲外であり、命令投入、監査、競合時のTransactionや再送時の副作用は確認できない。GETのRust側はREPEATABLE READ Transactionで読み取り、commitする（browser_finalizer_read.rs:153）。
- 報告（未検証）: 観測・既存資料: finalizer-start-roundtrip.tsvは自動コミットの開始と再送を比較し、一部条件でHTTP結果や命令数の差を記録している。手動POSTの同等性を証明する資料ではない。finalizer-handover.mdはRunnerのclaim・deliveryの比較であり、browser-entry-service-failures.mdの対象5操作にFinalizerは含まれない。

## Follow-up

- 手動POSTの完了判定には、旧start／executeの実装とProduction wiring、およびRustのbrowser_finalizer_start.rsと到達する永続化処理の読取範囲を追加する必要がある。成功・拒否・再送・競合時の命令と監査の副作用は、その範囲と利用可能な既存証拠で照合する。
