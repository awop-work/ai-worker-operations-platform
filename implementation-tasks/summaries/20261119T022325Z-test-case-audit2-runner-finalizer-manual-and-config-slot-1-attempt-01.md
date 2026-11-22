# test-case-audit2-runner-finalizer-manual-and-config 実行Summary

- Task: test-case-audit2-runner-finalizer-manual-and-config
- Worker: slot-1
- Attempt: e0c42e8a-43aa-4278-8902-dc37f111bd20
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T02:23:25.812Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定42行を判定した。148行は125行のテーブル駆動テスト内の動的サブテスト宣言であり、同じケース群として扱った。削除可は、確認した現在の製品経路と明示した代替テストに限る判断である。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git cat-file -e 8b19f239580201c5b686fb65d7850c9439cbde6f^{commit}: HEADが指定コミットと一致し、コミットの存在を確認。読み取り専用で調査し、テストは実行していない。
- CASE|tests/transport/finalizer-transport.test.ts|115|削除可|正常送信後に通知済みとなる経路は重要だが、実ResultとJournalの再送・通知済み遷移を現在のinstalled Task serviceのテストが確認する。|src/runtime/finalizer-production-loop.ts:119、tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:208、tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:399: 代替はfake単体ではなく実Journalを使う製品経路。
- CASE|tests/transport/finalizer-transport.test.ts|136|残す|Project scope不一致を通すと別ProjectのFinalizer操作を実行し得る。現在のpoll loopはcommandからscopeを構築するが、transport境界自体の拒否も検証する。|src/transport/finalizer-transport.ts:89、src/transport/finalizer-transport.ts:101、src/runtime/finalizer-production-loop.ts:95: 境界の負例。
- CASE|tests/transport/finalizer-transport.test.ts|149|削除可|JSONから構築される通常のcommandに変更するgetterはなく、getterの読取回数や複数不正時の優先順位は製品上の拒否条件ではない。|src/runtime/finalizer-production-loop.ts:95、src/transport/finalizer-transport.ts:65、tests/transport/finalizer-transport.test.ts:136: 通常のscope拒否は136行で維持。
- CASE|tests/transport/finalizer-transport.test.ts|173|削除可|digest、scope、sessionが同時に不正な場合のエラー優先順位を固定するテストで、どれかが不正なら実行前に拒否するという安全性とは別。|src/transport/finalizer-transport.ts:77、src/transport/finalizer-transport.ts:89、src/transport/finalizer-transport.ts:119: 単独不正の拒否は別途維持が必要。
- CASE|tests/transport/finalizer-transport.test.ts|187|削除可|送信失敗時に通知済みにしないことは必要だが、333行が同じdispatchAndSendの送信失敗と未markを検査し、実Journalでの再送も別テストにある。|tests/transport/finalizer-transport.test.ts:333、tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:399: fakeの重複を削除できる。
- CASE|tests/transport/finalizer-transport.test.ts|205|統合後削除可|Finalizer実行時に通常のErrorが出た場合の秘密値の非露出は必要だが、Proxyやgetterの多数の形状と検査回数は通常の受信経路に現れない。通常Errorを投げる実行失敗と安全なエラーを別の境界テストに移してから削除する。|src/transport/finalizer-transport.ts:158、tests/transport/finalizer-transport.test.ts:248、src/runtime/finalizer-production-loop.ts:119: 移行先にはexecuteから秘密値を含むErrorを投げ、返却エラーに値がないことと送信・markがないことを明示する。
- CASE|tests/transport/finalizer-transport.test.ts|281|削除可|直接sendResultのgetterの二度読みとreceiverを固定するケース。現在のinstalled Finalizer loopは明示senderを使うdispatchAndSendであり、実Journalの送信順序は別途検証される。|src/transport/finalizer-transport.ts:190、src/runtime/finalizer-production-loop.ts:119、tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:399: 旧直接deliveryの実装詳細に依存する検査。
- CASE|tests/transport/finalizer-transport.test.ts|333|残す|送信失敗と送信後mark失敗は異なり、後者は配送状態が未確定となる。現在のdispatchAndSendについて安全な診断と実行順序を検査する。|src/transport/finalizer-transport.ts:169、src/runtime/finalizer-production-loop.ts:119、tests/transport/finalizer-transport.test.ts:335: 直接sendResult側の枝は縮小可能だが、宣言全体の削除は推奨しない。
- CASE|tests/transport/finalizer-transport.test.ts|374|削除可|直接sendResultでの二度変化するsender getterと複数エラーの優先順位は現在のinstalled loopでは使われない。通常の送信・mark失敗の安全な診断は333行で確認する。|src/transport/finalizer-transport.ts:190、src/runtime/finalizer-production-loop.ts:119、tests/transport/finalizer-transport.test.ts:333: 直接delivery特有の検査。
- CASE|tests/transport/finalizer-transport.test.ts|401|統合後削除可|非同期execute中にsenderを選択し、結果送信後にmarkする振る舞いのうち、現在のloopに必要なのは明示senderによる送信とmarkの順序。実Journalの再送テストに送信完了前は未通知である検査を確実に残してから削除する。|src/runtime/finalizer-production-loop.ts:119、src/transport/finalizer-transport.ts:207、tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:310: default senderのgetter変更やthisの厳密な値は製品要件としては不要。
- CASE|tests/transport/finalizer-transport.test.ts|456|削除可|default senderのgetter例外と不正messageの診断優先順位は、現在のloopが明示senderを渡すため通常経路では発生しない。|src/transport/finalizer-transport.ts:207、src/runtime/finalizer-production-loop.ts:119: 安全な送信失敗診断は333行で維持。
- CASE|tests/unit/awop-09-21-c7-manual-integration.test.ts|47|残す|Gitのdiff、rename、treeから不正パスを受けた際にblobを読まずWAITINGにする。壊れると不正な内容の照合や意図しないblob読取につながる。|tests/unit/awop-09-21-c7-manual-integration.test.ts:47、src/repository/manual-integration-verification.ts:1164: 不正Git出力を対象とする負例。
- CASE|tests/unit/awop-09-21-c7-manual-integration.test.ts|85|残す|手動指定にRepository identityがない場合、Git照会前にWAITINGとする。欠落を許すと対象Repositoryを特定せず統合を確定する危険がある。|tests/unit/awop-09-21-c7-manual-integration.test.ts:85、src/repository/manual-integration-verification.ts:1094、requirements/04-workflow.md:226: 仕様上の対象同定。
- CASE|tests/unit/awop-09-21-c7-manual-integration.test.ts|110|残す|OPENのPR番号だけでは統合済みにせずWAITINGとする。壊れると未統合Taskを完了方向へ進め得る。|src/repository/manual-integration-verification.ts:1067、requirements/04-workflow.md:228: PR状態の負例。
- CASE|tests/unit/awop-09-21-c7-manual-integration.test.ts|140|残す|不正または認証情報入りPR URLをremote検査前に拒否し、秘密値を後段に流さない。|tests/unit/awop-09-21-c7-manual-integration.test.ts:140、src/repository/manual-integration-verification.ts:320、src/repository/manual-integration-verification.ts:1094: 入力と秘密情報の境界。
- CASE|tests/unit/awop-09-21-c7-manual-integration.test.ts|163|削除可|指定RepositoryとSnapshotが違う場合のWAITINGは、実Git fixtureを使う統合テストが同じ入力と理由コードを確認している。|src/repository/manual-integration-verification.ts:1102、tests/integration/awop-09-21-c7-manual-integration.test.ts:256、requirements/04-workflow.md:228: 統合テストはCIで実行対象。
- CASE|tests/unit/awop-09-21-c7-manual-integration.test.ts|193|残す|gh応答に必要なheadRepositoryを要求し、JSONをPR情報に変換する。壊れると手動PRの照合が失敗する。|tests/unit/awop-09-21-c7-manual-integration.test.ts:193、src/repository/manual-integration-verification.ts:489: 実行可能ファイルを隔離fixtureに置いたポート検査。
- CASE|tests/unit/awop-09-21-c7-manual-integration.test.ts|217|残す|overrideなしではPATHからghを解決するため、解決失敗は通常設定での手動PR照合を停止させる。193行は明示パスを使うので代替しない。|src/repository/manual-integration-verification.ts:450、tests/unit/awop-09-21-c7-manual-integration.test.ts:193、tests/unit/awop-09-21-c7-manual-integration.test.ts:217: 通常の実行可能ファイル解決を検査。
- CASE|tests/unit/awop-09-21-c7-manual-integration.test.ts|239|統合後削除可|ghが非ゼロ終了した場合、製品上必要なのは例外そのものではなく、手動照合が安全なWAITINGになること。終了失敗を返す隔離gh fixtureをverifyManualIntegrationへ接続し、REMOTE_STATE_UNKNOWNと秘密値非露出を確認してから置き換える。|src/repository/manual-integration-verification.ts:489、src/repository/manual-integration-verification.ts:1109、tests/unit/awop-09-21-c7-manual-integration.test.ts:239: 現テスト単独は例外しか確認しない。
- CASE|tests/integration/awop-09-21-c7-manual-integration.test.ts|153|残す|通常mergeの前後に無関係な変更がある場合でも、検証済み変更を特定して安全なEvidenceを返す。壊れると正しい統合を完了できないかローカルpathが流出する。|tests/integration/awop-09-21-c7-manual-integration.test.ts:153、src/repository/manual-integration-verification.ts:1196、requirements/04-workflow.md:224: 実Git履歴を使う正常経路。
- CASE|tests/integration/awop-09-21-c7-manual-integration.test.ts|181|残す|squashやcherry-pickではSHAが異なっても内容一致で統合を識別する必要がある。SHA同一性だけに依存すると正当な統合がWAITINGに留まる。|tests/integration/awop-09-21-c7-manual-integration.test.ts:181、src/repository/manual-integration-verification.ts:1196、src/repository/manual-integration-verification.ts:1204: 通常mergeとは異なる履歴。
- CASE|tests/integration/awop-09-21-c7-manual-integration.test.ts|216|残す|merge後にRevertされた変更を統合済みとしない。壊れると取り消された変更をDONEのEvidenceとして扱い得る。|tests/integration/awop-09-21-c7-manual-integration.test.ts:216、src/repository/manual-integration-verification.ts:1185、requirements/04-workflow.md:228: 実Git履歴を使うRevert負例。
- CASE|tests/integration/awop-09-21-c7-manual-integration.test.ts|233|残す|無関係な後続変更は許し、検証対象ファイルの後続変更やRepository不一致はWAITINGとする。壊れると誤った内容の完了、または正当な統合の停止が起こる。|tests/integration/awop-09-21-c7-manual-integration.test.ts:233、src/repository/manual-integration-verification.ts:1196: 実履歴での対象内容照合。
- CASE|tests/integration/awop-09-21-c7-manual-integration.test.ts|271|残す|検証済み削除がRemote基準Branchに反映されない場合、追加部分だけの一致で統合済みにしてはならない。|tests/integration/awop-09-21-c7-manual-integration.test.ts:271、src/repository/manual-integration-verification.ts:1164、requirements/04-workflow.md:228: 追加・変更のみの比較では代替できない。
- CASE|tests/integration/awop-09-21-c7-manual-integration.test.ts|290|残す|認証付きGit portが基準Branchをfetchできない場合はWAITINGとし、認証失敗の詳細をEvidenceへ出さない。|tests/integration/awop-09-21-c7-manual-integration.test.ts:290、src/repository/manual-integration-verification.ts:1130: 外部状態不明時の安全停止。
- CASE|tests/integration/awop-09-21-c7-manual-integration.test.ts|308|残す|選択commitの変更がRemote基準Branchに反映されていなければWAITINGとする。単にcommitが存在するだけで統合確認すると誤ってDONEへ進み得る。|tests/integration/awop-09-21-c7-manual-integration.test.ts:308、src/repository/manual-integration-verification.ts:1164、requirements/04-workflow.md:228: このfixtureは内容不一致を確認し、一般的なSHA ancestry必須を意味しない。
- CASE|tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts|32|削除可|アクセサや失敗するProxy trapは通常のJSON由来confirmationや信頼済みbinding producerからは生成されない。取得回数やtrap種類を固定せず通常の不正データ拒否を扱う。|tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:32、src/cancel/remote-cancel-repository-binding-state.ts:573、src/cancel/remote-cancel-runtime-state.ts:270: 通常の値と永続状態の検証は別途必要。
- CASE|tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts|58|残す|独立outbox instanceの送信済み遷移と別operation enqueueが並行する。壊れると未送信confirmationが消える、または再送される。|tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:58、src/cancel/remote-cancel-runtime-state.ts:270、src/runtime/remote-cancel-loop.ts:115: 並行永続化を検査。
- CASE|tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts|76|残す|Control Planeに拒否され隔離されたconfirmationが再起動や再enqueueで復活すると、不正なconfirmationの再送が続く。|tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:76、src/cancel/remote-cancel-runtime-state.ts:252、src/runtime/remote-cancel-loop.ts:130: terminal状態の永続性を検査。
- CASE|tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts|94|残す|信頼済みRepository bindingを複数instanceから同一公開でき、異なるlocal rootへの変更を拒否する。壊れるとRemote Cancelが別Repositoryを対象にし得る。|src/cancel/remote-cancel-repository-binding-state.ts:510、src/cancel/remote-cancel-repository-binding-state.ts:541、tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:94: 実filesystemを使うbindingの不変性。
- CASE|tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts|125,148|残す|同一bindingの同時exclusive-createでEEXIST後に再読込し、同一内容だけ受理する。壊れると競合時に別Repositoryへのbindingを上書きまたは誤認する。148行は125行内の各動的サブテスト宣言。|src/cancel/remote-cancel-repository-binding-state.ts:523、tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:125: 94行は既存ファイルの比較であり、競合後の再読込を代替しない。
- CASE|tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts|193|残す|Worktree lifecycleの信頼済みsourceが返したbindingをstoreに公開する接続を確認する。壊れると後続Remote Cancelが正しいlocal rootを解決できない。|src/execution/runner-task-ingress.ts:686、src/cancel/remote-cancel-repository-binding-state.ts:563、tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:193: sourceとstoreの接続を検査。
- CASE|tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts|226|残す|注入されたpost-Revert verifierが別operationのconfirmationを返した場合はoutboxに入れない。壊れると別操作の確認を送信し得る。|src/cancel/post-revert-confirmation-producer.ts:68、src/runtime/remote-cancel-loop.ts:123、tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:226: producerは明示的な構成・注入が必要で、固定の通常hostが自動生成するとは確認できない。
- CASE|tests/unit/awop-05-11-c2-runtime-configuration.test.ts|13|残す|Task通信の既定timeout・poll間隔と有効なoverrideが壊れると通信停止や過剰pollを招く。|src/runtime/runtime-configuration.ts:26、src/runtime/runtime-configuration.ts:46、src/runtime/remote-cancel-production-host.ts:1860: 通常起動の設定値。
- CASE|tests/unit/awop-05-11-c2-runtime-configuration.test.ts|27|残す|ゼロなど無効なtimeoutまたはpoll値を拒否し、設定値自体を診断へ含めない。71行は起動停止を確認するが両キーのparser契約を代替しない。|src/runtime/runtime-configuration.ts:29、tests/unit/awop-05-11-c2-runtime-configuration.test.ts:71: 両設定キーの入力境界。
- CASE|tests/unit/awop-05-11-c2-runtime-configuration.test.ts|38|残す|設定なしと対応CLIの選択を正しく解決する。壊れると通常のローカルCLI選択が無効になる。|src/runtime/runtime-configuration.ts:70、src/runtime/runner-ai-agent-settings.ts:36: 保存設定がない場合のfallback。
- CASE|tests/unit/awop-05-11-c2-runtime-configuration.test.ts|50|残す|未対応CLI指定はfail closedし、入力値を診断に出さない。壊れると誤ったadapter選択や秘密値の漏出につながる。|src/runtime/runtime-configuration.ts:70、src/runtime/runner-ai-agent-settings.ts:36: CLI選択の負例。
- CASE|tests/unit/awop-05-11-c2-runtime-configuration.test.ts|57|残す|HTTP originを正規化し、認証情報やpath等を含むURLを拒否する。壊れると誤接続や認証情報の露出につながる。|src/runtime/runtime-configuration.ts:82、src/runtime/cli.ts:770: health以外でも使われるURL境界。
- CASE|tests/unit/awop-05-11-c2-runtime-configuration.test.ts|65|残す|health応答が設定の成否を返し、URLを含まないことを確認する。parser単体57行はhealth出力にURLを追加する回帰を検出できない。|src/runtime/health.ts:8、tests/unit/awop-05-11-c2-runtime-configuration.test.ts:57: 利用者向けhealth出力の境界。
- CASE|tests/unit/awop-05-11-c2-runtime-configuration.test.ts|71|残す|無効なTask通信設定でinstalled serviceがcredential storeを開く前に停止し、安全な診断だけを返す。|src/runtime/remote-cancel-production-host.ts:1860、tests/unit/awop-05-11-c2-runtime-configuration.test.ts:71: parser単体にはない起動順序の検査。
- CASE|tests/unit/awop-05-11-c2-runtime-configuration.test.ts|93|削除可|process.envをProxyに差し替えgetterが投げる状況は通常のinstalled service設定読取では発生しない。実際に不正な環境値を与えた起動停止と診断の秘匿は71行で検査する。|src/runtime/remote-cancel-production-host.ts:1860、tests/unit/awop-05-11-c2-runtime-configuration.test.ts:71: 人工的な環境オブジェクト例外に限定。

## Findings

- 報告（未検証）: 手動統合は要件上、対象Repository、基準Branch、検証済み内容、Revertの照合が必要。固定ソースではingressが注入されたverification portを使い、port未設定なら停止する。通常hostがそのportを自動生成する証拠は確認できず、単体・統合テストの成功を通常入口の完結した実装の証明とは扱わない。参照: requirements/04-workflow.md:224、src/execution/runner-task-ingress.ts:704、src/execution/runner-task-ingress.ts:807、src/runtime/main.ts:400。
- 報告（未検証）: Finalizerの現在のinstalled loopはdispatchAndSendに明示senderを渡し、pending commandから実Resultを再送する。実Journalを使う統合テストは拒否後の同一Result再送、NOT_NOTIFIEDからNOTIFIEDへの遷移、Git一回を確認する。参照: src/runtime/finalizer-production-loop.ts:87、tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:208。
- 報告（未検証）: 指定のintegrationテストはpackage.jsonのintegration収集対象であり、CIもcompiled integration suiteを実行する。今回は隔離環境を準備しておらず、テスト実行結果は主張しない。参照: package.json:16、package.json:23、.github/workflows/ci.yml:78。

## Follow-up

- なし
