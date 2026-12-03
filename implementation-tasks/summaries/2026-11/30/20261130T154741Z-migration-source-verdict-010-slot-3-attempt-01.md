# migration-source-verdict-010 実行Summary

- Task: migration-source-verdict-010
- Worker: slot-3
- Attempt: f7219d8f-59bf-4957-b76f-83f23bcffda5
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:47:41.501Z

## 実行結果

固定版の主要な対応箇所と呼出元を比較した。11ファイルすべてについて差異または未確認点を記載したが、全分岐と失敗時の副作用の照合は完了していない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8^{commit}; git rev-parse --verify f25d5bc^{commit}: 両固定版を確認。git は一時キャッシュを作成できない警告を出したが、両コミットを解決した。
- git show / git grep: 指定された固定版のソースと呼出元を読み取り専用で調査。テストや製品の実行は行っていない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/runtime/request-impact-analysis.ts:9,23 | 配布:crates/awop-runner/src/conversation/intake.rs:182、crates/awop-runner/src/cli_adapters/mod.rs:313、crates/awop-runner/src/conversation/host.rs:418 | 旧版はversion 3の影響分析指示とprovider出力の検証・結果ID生成を行う。配布版にも指示、version検査、hostからの指示選択がある。出力の全検証分岐と失敗時の結果送信を照合する証拠が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/runtime/request-intake-conversation.ts:15,46,100,119 | 配布:crates/awop-runner/src/conversation/intake.rs:163、crates/awop-runner/src/cli_adapters/mod.rs:230,273、crates/awop-runner/src/conversation/host.rs:59 | 旧版はintake文脈の選択、provider結果の検証、version 3の契約草案にimpactAnalysisを必須化し、adapterを包む。配布版に各versionの指示と検証処理があるが、旧版のエラー分類と全入力形態の互換性は未照合。
- 報告（未検証）: 3 | 保留 | 旧:src/runtime/runner-conversation-production-host.ts:135,180,218,267 | 配布:crates/awop-runner/src/runtime.rs:1201、crates/awop-runner/src/runtime/installed_conversation.rs:396,499、crates/awop-runner/src/conversation/host.rs:59 | 旧版はtransportとsupervisorを構成し、登録・repository bindingを確認してCLIを実行する。配布版の通常runtimeはinstalled conversationを起動し、claim後に登録・sessionを確認する。停止・同時実行・binding不一致時の全副作用は未照合。
- 報告（未検証）: 4 | 保留 | 旧:src/runtime/runner-conversation.ts:336,472,812 | 配布:crates/awop-runner/src/conversation/journal.rs:34,153、crates/awop-runner/src/runtime/installed_conversation.rs:396 | 旧版は永続・メモリjournalとconversation supervisorを提供する。配布版にjournalとinstalled claim処理があるが、重複command、再送、復旧および失敗時のjournal状態を個別に追う必要がある。
- 報告（未検証）: 5 | 一部欠落 | 旧:src/runtime/specification-intent-conversation.ts:62,74,93,100、src/runtime/remote-cancel-production-host.ts:995 | 配布:crates/awop-runner/src/conversation/specification.rs:171,317,357；crates/awop-runner/src全体のspecification呼出を探索 | 旧版はcontext providerが構成された場合、質問・回答を分類し、任意のsinkを呼び、下位supervisor実行後にreview payloadを返す。配布版には分類・回答処理があるが、src内でその関数の通常実行時呼出は見つからず、同じ会話への組込みとsinkの接続を確認できない。
- 報告（未検証）: 6 | 一部欠落 | 旧:src/runtime/specification-intent-review-wire.ts:18,41,73、src/runtime/specification-intent-conversation.ts:95 | 配布:crates/awop-runner/src/conversation/specification.rs:46,53；crates/awop-runner/src全体のspecification呼出を探索 | 旧版はreview payloadを公開Protocol parserで検証し、不正なら拒否する。配布版にreview値の構築はあるが、通常会話からの呼出が見つからない。構築値の完全なwire検証の同等性も未確認。
- 報告（未検証）: 7 | 一部欠落 | 旧:src/runtime/specification-intent-supervisor.ts:514,578,591、src/runtime/specification-intent-conversation.ts:79,105 | 配布:crates/awop-runner/src/conversation/specification.rs:171,206,317；crates/awop-runner/src全体のspecification呼出を探索 | 旧版は証拠を分類し、回答を解決してControl Plane向け判断を生成する。配布版にもclassifyとresolve_answerがあるが、通常起動からの呼出は見つからず、単体テスト内の呼出は存在する。個々の分類分岐の同等性は未照合。
- 報告（未検証）: 8 | 一部欠落 | 旧:src/runtime/task-workflow-dispatch.ts:24,34,47,53、src/execution/runner-task-ingress.ts:750 | 配布:crates/awop-runner/src/workflow/dispatch.rs:89,151,295；crates/awop-runner/src/runtimeおよびexecutionの呼出を探索 | 旧版はstageと実行種別を確認して境界経由で実行し、無効な構造化結果は成功終了でもFAILEDにする。配布版のdispatchにも検証と失敗処理があるが、executeおよびexecute_agent_in_worktreeの通常runtimeからの呼出は確認できず、後者の呼出は同ファイルのテストに見られる。
- 報告（未検証）: 9 | 保留 | 旧:src/runtime/task-workflow-host.ts:182,293、src/runtime/remote-cancel-production-host.ts:1268 | 配布:crates/awop-runner/src/workflow/content.rs:372、crates/awop-runner/src/workflow/channel.rs:138、crates/awop-runner/src/workflow/dispatch.rs:151 | 旧版はworktree内容の観測とworkflow hostを提供し、production hostが構成する。配布版には内容観測、結果channel、worktree内実行があるが、通常実行への接続とファイル競合・不正結果時の副作用を確認する証拠が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/runtime/task-workflow-results.ts:14,46,110,122,135,203,256 | 配布:crates/awop-runner/src/workflow/result.rs:11,22,36,43、crates/awop-runner/src/execution/ingress.rs:496、crates/awop-runner/src/transport/task_result.rs:238 | 旧版はprivacy、impact reviewの証拠参照、決定的result ID、traceおよび通知元を検証する。配布版の結果identityとterminal検証はingressと送信側から使われる。impact review証拠、通知元照合、旧ID別名の各分岐の対応は未確認。
- 報告（未検証）: 11 | 保留 | 旧:src/transport/conversation-transport-http.ts:171,190,230,251,282,316 | 配布:crates/awop-runner/src/transport/conversation.rs:39,54,65,84,96,108、crates/awop-runner/src/runtime/installed_conversation.rs:408 | 旧版は開始入力・chat context・session・claim応答の検証とHTTP障害分類を行う。配布版にsession、claim、context、deliveryの検証とinstalled呼出があるが、HTTP状態別の失敗分類、timeout、再試行と結果送達の全経路は未照合。

## Follow-up

- 各保留項目について、旧版の残る分岐と配布版の実行経路・失敗時副作用を固定SHAで追跡する。
- 仕様意図およびworkflow dispatchについて、通常起動からの間接呼出の有無をさらに確認し、確認できた範囲で単体試験限定か未接続かを確定する。
