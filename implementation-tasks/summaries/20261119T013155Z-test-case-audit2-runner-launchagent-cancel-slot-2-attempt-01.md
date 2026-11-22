# test-case-audit2-runner-launchagent-cancel 実行Summary

- Task: test-case-audit2-runner-launchagent-cancel
- Worker: slot-2
- Attempt: 31b91aba-eee5-4db5-bb46-878239174ea8
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T01:31:55.981Z

## 実行結果

固定コミット8b19f239580201c5b686fb65d7850c9439cbde6fの指定35宣言を判定した。34宣言は残し、1宣言は代替テストに検証を追加した後に削除できる。読み取り専用で照合し、テストや実機は実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-05-04-launchagent.test.ts|123|残す|ログイン起動やクラッシュ後の再起動に必要なplist設定が壊れると常駐できない。|runner:src/installation/launch-agent-plist.ts:108、spec:requirements/05-local-runner.md:54: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|147|統合後削除可|旧plistのbundle association欠落を読み取れないと既存導入の更新・解除が失敗する。237行の旧plist更新・解除テストに、旧plistの解析結果のassociationとlabelの検証を移すことが条件。|runner:tests/unit/awop-05-04-launchagent.test.ts:237、runner:src/installation/launch-agent-plist.ts:168: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|163|残す|異なるbundle identifierのplistを既存Runnerのものとして受理すると、他のサービスを置換・解除するおそれがある。|runner:src/installation/launch-agent-plist.ts:168、runner:src/installation/launch-agent.ts:957: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|175|残す|相対実行パスなど不正な生成入力が通ると誤った起動設定を作り、例外に入力を含めるとローカル情報を漏らす。|runner:src/installation/launch-agent-plist.ts:514、runner:src/installation/launch-agent-plist.ts:545: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|183|残す|不正XML、不正文字、未知の設定を受理すると安全でない既存plistを処理する。エラーへの入力混入も検出する。|runner:src/installation/launch-agent-plist.ts:493、runner:src/installation/launch-agent.ts:957: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|199|残す|正常登録でcurrentの実行ファイルやユーザーGUI domainを誤るとログイン起動できない、またはユーザー範囲を逸脱する。|runner:src/installation/launch-agent.ts:946、spec:requirements/05-local-runner.md:66: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|237|残す|旧形式からの更新・解除と、無関係な実行パスの拒否を製品の公開lifecycle経由で確認する。誤ると更新不能または他の設定を解除する。|runner:src/installation/launch-agent.ts:957、runner:src/installation/launch-agent.ts:989: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|294|残す|currentを切り替えた後の再登録で新Versionが観測されないと更新後も旧状態を使う。このケースは正常な切替を確認するもので、不一致Versionの拒否までは確認しない。|runner:src/installation/launch-agent.ts:648、runner:src/installation/launch-agent.ts:949、spec:requirements/05-local-runner.md:66: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|317|残す|current先に実行ファイルがない状態でbootstrapすると起動不能なサービスを登録する。|runner:src/installation/launch-agent.ts:648、runner:src/installation/launch-agent.ts:949: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|332|残す|realpath失敗時に登録を止め、安全なエラーに分類しないと無効なパスで登録したりローカルパスを漏らしたりする。|runner:src/installation/launch-agent.ts:648、runner:src/installation/launch-agent.ts:702: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|355|残す|既存plistが不正なとき置換やbootstrapを行うと、所有を確認できないファイルが失われる。|runner:src/installation/launch-agent.ts:954: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|377|残す|既存plistの置換後にbootstrapが失敗した場合、以前の内容を復元できないと以前の設定が失われる。|runner:src/installation/launch-agent.ts:962、runner:src/installation/launch-agent.ts:782: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|407|残す|初回登録のbootstrap失敗後に新規plistが残ると、登録失敗にもかかわらず次回ログインで起動し得る。既存plistの復元を扱う377行とは事前状態が異なる。|runner:src/installation/launch-agent.ts:782、runner:src/installation/launch-agent.ts:965: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|427|残す|launchctlが例外を投げた場合も以前のplistを復元し、コマンド出力やパスをエラーに露出しない必要がある。377行の非zero終了とは故障経路が異なる。|runner:src/installation/launch-agent.ts:808、runner:src/installation/launch-agent.ts:965: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|446|残す|正常解除で当該ユーザーのlabelを停止しplistを除去できなければuninstall後も起動設定が残る。|runner:src/installation/launch-agent.ts:981、spec:requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|473|残す|停止失敗または例外の後にplistを消すと、稼働状態が不明なまま復旧・再試行に必要な設定が失われる。|runner:src/installation/launch-agent.ts:1003、runner:src/installation/launch-agent.ts:1012: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|495|残す|root UIDやhome外のinstall rootを許すとuser scopeを逸脱する。|runner:src/installation/launch-agent.ts:357、runner:src/installation/launch-agent.ts:369、spec:requirements/05-local-runner.md:66: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|518|残す|LaunchAgentsへの経路がhome外を指すsymlinkの場合、字句上の範囲確認だけでは外部へplistを書き込める。|runner:src/installation/launch-agent.ts:702、runner:src/installation/launch-agent.ts:951: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|553|残す|launchd上のjobが消えても旧processが生存する場合、終了確認前の再起動は二重起動を招く。タイムアウト後の再試行でも捕捉PIDを保持する必要がある。|runner:src/installation/launch-agent.ts:859、runner:src/installation/launch-agent.ts:869、runner:tests/unit/awop-05-04-launchagent.test.ts:576: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|595|残す|未ロード、待機中、spawn予定、状態不明、bootout応答喪失を区別しないと、停止未確認で再登録したり不必要に停止操作を再実行したりする。|runner:src/installation/launch-agent.ts:826、runner:src/installation/launch-agent.ts:869、runner:tests/unit/awop-05-04-launchagent.test.ts:599: 静的照合
- CASE|tests/unit/awop-05-04-launchagent.test.ts|637|残す|bootstrap失敗に加えて旧plistの復元も失敗したとき、復元失敗を隠すと旧設定が戻ったと誤認し、残存一時ファイルも見逃す。|runner:src/installation/launch-agent.ts:757、runner:src/installation/launch-agent.ts:965: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|64|残す|Journalの受領失敗や偽の例外codeの後に外部操作を始めると、意図を記録しない遠隔変更が発生する。|runner:src/cancel/remote-cancel-finalizer.ts:544、runner:src/cancel/remote-cancel-finalizer.ts:593: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|85|残す|PR Close成功後に結果保存が失敗した場合、再試行で実状態を確認せずCloseを再発行すると外部操作の重複を招く。|runner:src/cancel/remote-cancel-finalizer.ts:493、runner:src/cancel/remote-cancel-finalizer.ts:582、runner:tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts:110: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|120|残す|対象PRが既にclosed、branchが既にabsentの場合、再変更せず実状態を成功として確認できないと安全な復旧が止まる。|runner:src/cancel/remote-cancel-finalizer.ts:502、runner:src/cancel/remote-cancel-finalizer.ts:520、spec:requirements/07-conflict-and-gates.md:333: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|156|残す|PRのhead名・base名・OIDが操作前後に変化した場合、誤対象のCloseや別状態の成功確定を防ぐ。操作前は拒否、後は不明として区別する。|runner:src/cancel/remote-cancel-finalizer.ts:496、runner:src/cancel/remote-cancel-finalizer.ts:504: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|188|残す|削除前にremote branchのOIDが変わった場合、そのまま削除すると更新された第三者の変更を失う。PR identityを扱う156行とは対象と操作が異なる。|runner:src/cancel/remote-cancel-finalizer.ts:517、runner:src/cancel/remote-cancel-finalizer.ts:521: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|216|残す|統合済み変更のRevert Requestは1件だけ作り、openの間は完了扱いにせず、統合確認後に結果を保存・通知する必要がある。|runner:src/cancel/remote-cancel-finalizer.ts:460、runner:src/cancel/remote-cancel-finalizer.ts:429、spec:requirements/07-conflict-and-gates.md:333: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|297|残す|保存済み結果のreplay時にbindingを解決できなくなった場合、既存結果を新たな拒否結果で上書き・通知済みにすると結果の同一性が壊れる。|runner:src/cancel/remote-cancel-finalizer.ts:557、runner:src/cancel/remote-cancel-finalizer.ts:565: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|321|残す|初回のbinding解決失敗では外部操作せず拒否結果を保存してから通知する必要がある。297行は保存済み結果の再送時であり事前状態が異なる。|runner:src/cancel/remote-cancel-finalizer.ts:557、runner:src/cancel/remote-cancel-finalizer.ts:578、runner:src/cancel/remote-cancel-finalizer.ts:585: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|341|残す|保存済み結果のreplay時には遠隔状態を再確認し、時刻などを作り直さず元の結果を返す必要がある。違う結果を返すと通知の同一性が崩れる。|runner:src/cancel/remote-cancel-finalizer.ts:565、runner:src/cancel/remote-cancel-finalizer.ts:572: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|366|残す|保存後にPRが再度openになった場合やdispatch attemptが変わった場合、古い成功結果を置換・通知すると異なる状態や実行を誤って確定する。|runner:src/cancel/remote-cancel-finalizer.ts:544、runner:src/cancel/remote-cancel-finalizer.ts:565、runner:tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts:385: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|396|残す|保存済みUNKNOWNの後にRevert統合が観測されても、新しいattemptで既存結果を成功に置き換えたり通知済みにしたりすると結果の同一性が壊れる。|runner:src/cancel/remote-cancel-finalizer.ts:565、runner:tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts:414: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|427|残す|受領後、binding解決後、結果保存後の各時点でSessionが無効化された場合、以後の処理や通知を止めつつ保存済みJournalを保つ。|runner:src/cancel/remote-cancel-finalizer.ts:554、runner:src/cancel/remote-cancel-finalizer.ts:564、runner:src/cancel/remote-cancel-finalizer.ts:591: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|471|残す|操作意図の記録後にSessionが切れ、新しいclaimで再開する場合、新attemptの結果をpendingから再送・通知できないと復旧が停滞する。|runner:src/cancel/remote-cancel-finalizer.ts:544、runner:src/cancel/remote-cancel-finalizer.ts:597、runner:tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts:490: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts|506|残す|Close、branch削除、Revertの観測中または変更中にSessionが変わった場合、新しいprocessを止める。変更中断後の再実行は実状態を再観測し、変更を重複させない必要がある。|runner:src/cancel/remote-cancel-finalizer.ts:383、runner:src/cancel/remote-cancel-finalizer.ts:493、runner:tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts:543: 静的照合

## Findings

- 報告（未検証）: 対象テストは公開lifecycleおよびfinalizerの実行経路を中心に照合した。Runnerの呼出し経路はsrc/installation/installation-lifecycle.ts:160、src/runtime/remote-cancel-loop.ts:303にある。
- 報告（未検証）: LaunchAgentの294行は正常なVersion切替の回帰を検出するが、currentと要求Versionの不一致時に登録を拒否すること自体は検証していない。
- 報告（未検証）: 実launchd、実Gitサービス、隔離環境でのテスト実行は行っていない。判定は指定コミットのテスト、製品コード、要件の静的な照合に基づく。

## Follow-up

- なし
