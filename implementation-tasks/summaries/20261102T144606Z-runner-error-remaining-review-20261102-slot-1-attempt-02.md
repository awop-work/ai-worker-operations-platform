# runner-error-remaining-review-20261102 実行Summary

- Task: runner-error-remaining-review-20261102
- Worker: slot-1
- Attempt: 351ab51a-3aa5-4ca5-9a7c-00672ae824a7
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-02T14:46:06.357Z

## 実行結果

前回レポートに、静的解析、Runtime設定、汎用的な外部エラーコード消費の調査結果を追加した。src全体を対象にパターン検索したが、全153 production sourceファイルの個別確認とProtocol契約の照合は完了しておらず、同等の実装を含む完全な棚卸しとは判定しない。

## 変更Path

- なし

## 検証

- src全体のcreateTaggedError、isTaggedError、Object.assign、Error型、code・message・cause・nameの分割検索と関連箇所の読み取り: 読み取りのみ実施。主要パターンは切り詰めのない検索結果で確認した。一部の広いError検索は出力が切り詰められ、全ファイルの個別確認は未完了。
- 前回report.json、requirements/05-local-runner.md、関連testsの読み取り: 再接続時の照合、Session fencing、認証情報保護、Process停止の要件と既存テストの一部を確認した。テストやアプリケーションは起動していない。

## Findings

- 報告（未検証）: 観測: createTaggedError／isTaggedErrorの本番使用は、Transport Session・Task HTTP、Journal・Checkpoint、Git Finalizer・照合・Worktree、初期解析、Repository identity、CLI、LaunchAgent、Artifact scanner・retry・previewの15 familyに分かれる。前回レポートの各呼び出し経路に加え、src/artifacts/artifact-preview-share.ts:1071と:1089は同familyを再送出し、未知の失敗を安全なエラーへ変換する。Secret検査を要求する分岐は同ファイル:887以降にある。
- 報告（未検証）: 観測: src/initial-analysis/static-code-graph.ts:56と:108は上限到達を通常Errorのmessageで表し、src/initial-analysis/static-code-graph-worker.ts:20が上限と解析失敗を分けてworker結果にする。呼び出し元のsrc/initial-analysis/generic-git-analyzer.ts:206は両方を含むworker失敗を同じGit inspection失敗へ変換する。現時点で、この区別が本番のretryや認可を変える証拠は確認できなかった。tests/unit/initial-analysis/static-code-graph-worker.test.tsには解析失敗の検証がある。
- 報告（未検証）: 観測: src/runtime/runtime-configuration.ts:6は発行済みErrorをWeakMapに記録し、:115で固定の安全な設定メッセージだけを返す。src/runtime/main.ts:1498と:1597が表示に使用する。URL・provider・timeoutの設定値をそのまま表示しないための境界であり、汎用的なError.messageの表示へ置き換えると秘密値を露出し得る。tests/unit/awop-05-11-c2-runtime-configuration.test.tsとtests/unit/awop-05-10-r6-c3-runner-installation-cli.test.tsが関連する。
- 報告（未検証）: 観測: Runner固有の発行エラーだけでなく、外部由来のcodeも本番判断に使われる。src/security/process-group.ts:396以降はESRCHを不在、EPERMを存在またはsignal拒否として扱い、cleanupの安全性に関わる。src/security/egress-connection.ts:97はDNSのENODATA／ENOTFOUNDを空の解決結果として扱う。src/cancel/remote-cancel-repository-binding-state.ts:286などはENOENT／EEXISTを永続化処理で扱う。これらはテスト専用codeではなく、Nodeや注入portとの契約である。
- 報告（未検証）: 観測: src/runtime/cli-adapters/cli-availability-report.ts:212はErrorまたはrecordの汎用codeからNOT_INSTALLED／NOT_AUTHENTICATEDを表示用状態に変換し、未知値はunknownにする。src/runtime/runner-cli-chat.ts:12は例外ではなくtransportの構造化結果を検証し、未知codeをUNEXPECTED_FAILUREにする。両者をRunner固有error factoryの利用と混同しない。
- 報告（未検証）: 観測: src/runtime/cli-task-transport.ts:88のObject.assignによるErrorは本番のstatus・credential・session失敗を表すが、検索した本番guard呼び出しは同ファイル内での再送出に使われる。tests/integration/parent-cli-task-gate/parent-cli-runner-http.ts:491などにはcodeを消費するテスト用アダプタがあるため、テスト側の消費と本番側の判断を区別する必要がある。src/transport/finalizer-transport.ts:38は別のObject.assignとWeakSetを使い、本番で既知エラーの伝播に関わる。
- 報告（未検証）: 提案: 独立した小規模候補として静的解析の上限・解析失敗を構造化結果でworkerまで渡し、予期しない失敗には直接のbuilt-in Errorを使う。上限、解析失敗、正常結果、worker異常終了、終了後のworker解放を検証し、generic-git-analyzerの既存の安全な失敗への変換を維持する。
- 報告（未検証）: 提案: Runtime設定は、設定読取側とmain側を一体として、想定される設定不備を固定の安全な理由を持つ構造化結果へ移す候補とする。未設定、不正URL、credentialを含むURL、不正provider・timeout、未知の例外を検証し、入力値や秘密値を表示しないことを維持する。既存のWeakMapを別の発行台帳に置き換える提案ではない。
- 報告（未検証）: 提案: CLI Task HTTP、Conversation、CLI adapterの分類変更はそれぞれproducerと実際のconsumerを含む別単位とし、想定される失敗を構造化結果にする。401／403、409、credential不可、stale session、未知失敗、認証・秘密／Path候補、process cleanupを各境界で検証する。前回レポートの発行元identityやfactoryの導入提案は、今回の制約に従い撤回する。
- 報告（未検証）: 提案: Journal／Git、再接続、Artifactの各familyは安全判断をまたぐため別々に扱う。変更時はそれぞれidentity・generation不一致と確定済み結果、未確認Git操作の再実行防止、checkpoint不正、送信順序・retry上限・秘密隔離を回帰検証する。既存の認可、復旧、retry、credential isolation、session fencingを変更する根拠は得られていない。

## Follow-up

- 残るproduction sourceを個別に確認し、異なる構文の同等factoryや間接的なcode消費を棚卸しする。指定されたprotocol/runner-apiの契約と注入portの形状互換性も、変更前に照合する。
- テストは実行していない。実装時は各変更単位に対応する局所テストと型検査を実施する。
