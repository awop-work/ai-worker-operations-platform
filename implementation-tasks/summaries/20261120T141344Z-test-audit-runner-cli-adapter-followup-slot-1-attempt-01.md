# test-audit-runner-cli-adapter-followup 実行Summary

- Task: test-audit-runner-cli-adapter-followup
- Worker: slot-1
- Attempt: 3e6ff7f4-e6f8-46ea-b53c-658fb162de69
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T14:13:44.584Z

## 実行結果

静的監査を完了。対象は直接登録10件と生成登録3件の計13件。主分類はA 10件、B 2件、U 1件。Dは価値とは別軸で、複数のテスト名が主張する非実行・秘匿・プロセスグループ保証に観測不足がある。テストは実行していない。

## 変更Path

- なし

## 検証

- 実行なし（read-only静的監査）: 対象ソース、関連テスト、要件、Ticket、CI設定を読み取りで照合。テスト・ビルド・ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 根拠: requirements/09-interface-and-artifacts.md:152-162 は両CLIの共通契約、認証、SecretとPathの送信前制限を要求する。implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-21-C11-D0-runner-cli-adapters.md:24-37 は共通Port、未導入・未認証、安全な結果、停止とContext上限を対象とする。以下の行番号はすべて runner/tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts。
- 報告（未検証）: 83 A: 両providerのrespond関数、READY、REQUEST_MESSAGEの共通結果を観測。Node子プロセスは実際に起動するがCLI出力はstub、認証はmock。integration/awop-09-21-c11-d0/cli-adapters.test.ts:78,131はそれぞれ片方ずつhostまたはPATHを介すため、この一登録内の両provider共通Port確認の完全な代替とは断定しない。
- 報告（未検証）: 100 A: CODEX選択時のavailability全体と未知provider OPENAIの設定拒否を観測。c12/cli-availability-report.test.ts:119は両providerの報告変換を検査するが、未知provider拒否や同じavailability shapeを検査しない。
- 報告（未検証）: 115 B: Codex JSONLで2件のagent_messageの最後を選びapprovalを捨てる結果を観測。integration/awop-09-21-c11-d0/cli-adapters.test.ts:131-165も同じ実adapter・同じ2件とapprovalのfault・最終結果を検査し、さらにPATH探索を実施。CIに選択される統合テストを維持することがBの前提。どちらも実Codexではなく子プロセスstub。
- 報告（未検証）: 130 B、D観測不足: 未導入のinspectとRUNNER_UNAVAILABLE、未認証のinspectとAUTHENTICATION_FAILEDを観測。unit/awop-09-21-c11/runner-owner-cli-composition.test.ts:143-165は同じprovider、同じ故障と結果を実adapterを包むcomposition経由で検査する代替。ただし両者ともconversation起動の有無をmarker等で直接観測しないため、タイトルの『never start』は独立した実行防止保証ではない。
- 報告（未検証）: 145 A、D観測不足: 入力Contextのsecret、絶対Path、サイズ超過の各ケースでPAYLOAD_INVALIDを観測。conversation-failure-diagnostics.test.ts:50-89は同種faultのdiagnostic codeとSAFE_STOPPEDを観測するが、同じreasonCode・各providerをすべて検査しない。子プロセスへの入力前であることはmarkerなしでは検証されていない。
- 報告（未検証）: 166 A、D観測不足: readinessを報告した実Node子プロセスについてstopの3秒未満、PID消滅、RUNNER_UNAVAILABLEを観測。283はinspection中のprobeであり会話processの代替ではない。子はraw outputを出さず、結果全体の秘匿も検査しないため『without raw output』自体は実証されない。
- 報告（未検証）: 232 生成case text='safe final reply' A: secret/pathを含むcommand_execution進捗を伴っても安全な最終メッセージを返すことを観測。115やintegration:131はapprovalを使うがsecret/pathを含むtool進捗を使わないため同じfaultではない。
- 報告（未検証）: 232 生成case text='[local path omitted] A: 同じ危険なtool進捗の後の最終PathをPAYLOAD_INVALIDにする。conversation-failure-diagnostics.test.ts:65は最終Pathのdiagnosticを検査するが、危険なtool進捗と最終結果の分離は検査しない。
- 報告（未検証）: 232 生成case text='api_key: do-not-send' A: 同じ危険なtool進捗の後の最終SecretをPAYLOAD_INVALIDにする。integration/awop-09-21-c11-d0/cli-adapters.test.ts:109はClaudeの最終SecretでありCodex JSONLとtool進捗の組合せではない。
- 報告（未検証）: 246 A: 保留中のmock認証に対するinspect重複拒否、respondのsafe stop、stop後UNAVAILABLE、遅延成功無視、再inspect回復、refresh中snapshot消去を観測。c12/cli-availability-report.test.ts:119-155は既知snapshotの報告であり保留・中断・遅延成功の境界を代替しない。version probeは実Node子プロセス。
- 報告（未検証）: 267 A、D観測不足: 登録1件内の逐次3パラメータは(versionExit, authExit, expected)=(1,0,UNAVAILABLE),(0,1,NOT_AUTHENTICATED),(0,0,READY)、さらにthrowするmock認証を検査。実Node version/auth probeの終了コードとavailabilityへのsynthetic文字列非混入を観測。指定されたconversationコマンドが起動していないことはmarker等では観測しない。これらのループは追加のtest登録ではない。
- 報告（未検証）: 283 A、D観測不足: SIGTERMを無視する実version probeをstopし、UNAVAILABLEとprobe PID消滅を観測する。166は通常conversationの停止で、inspection probeとSIGTERM耐性のfaultを代替しない。孫プロセスを生成していないためタイトルのprocess group全体の終了は証明しない。
- 報告（未検証）: 306 U: exported error mapのINVALID_OUTPUTについてReflect.setがfalseで値が維持されることを観測。src/runtime/cli-adapters/cli-adapter-contract.ts:43-55はObject.freezeで、diagnosticsなどがメッセージを使用するが、実行時変更不能自体が守るべき公開契約か、低価値の実装詳細かは確認できない。FやCへの断定はしない。
- 報告（未検証）: CI選択と価値は別: runner/package.json:21-23 のコンパイルincludeとunit globは当該1階層下のファイルを選択し、.github/workflows/ci.yml:72-87はunitとintegrationの両compiled suiteを指定する。これは設定上の選択であり、今回の実行成功やCI実績を意味しない。
- 報告（未検証）: Eは高コストの冗長性を立証する時間・代替境界の根拠がないため未分類。Fはobsolete/unreachableと互換性を確認しておらず未分類。Dは登録全体が無効という意味ではなく、上記の個別主張に対するアサーション不足として付記した。

## Follow-up

- 必要なら起動抑止を観測する独立marker、raw output漏出の検査、子孫を含むprocess group停止の検査を別途検討する。これらは現時点の監査提案であり実装・実行していない。
- 306の変更不能性が意図された契約か担当者に確認する。
