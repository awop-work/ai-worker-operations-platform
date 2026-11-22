# test-case-audit2-runner-scanner-retry 実行Summary

- Task: test-case-audit2-runner-scanner-retry
- Worker: slot-1
- Attempt: f73a11d3-d2b5-490a-8103-32f73fc24e84
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T01:46:02.148Z

## 実行結果

固定コミットの指定52宣言を読み取り、送信前検査・再送・認可・transportの境界を照合した。製品経路で必要なケースは残すと判断した。注入された異常アダプターや限定的な公開経路については、実際の利用可能性または代替テストの照合が不足するため未判定とした。ファイル変更・テスト実行・外部接続は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|475|残す|偽のPASSED入力が直接送信境界へ渡ると未検査データを送信し得る|src/artifacts/artifact-secret-scanner.ts:681、requirements/09-interface-and-artifacts.md:222: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|620|残す|同一Artifactの伏字候補の並行再送で所有権が分離すると二重送信し得る|src/artifacts/artifact-secret-send-retry.ts:280、src/artifacts/artifact-secret-send-retry.ts:724: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|710|未判定|分離scan/send経路で未送信の送信失敗を再試行するケース。製品でこの分離アダプターが利用される条件と代替テストの照合が不足|src/artifacts/artifact-secret-send-retry.ts:483、src/artifacts/artifact-secret-send-retry.ts:831: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|736|未判定|送信失敗後にScannerが矛盾する入力不正を返すケース。製品Scannerでその矛盾が発生し得る根拠が不足|src/artifacts/artifact-secret-send-retry.ts:913、src/artifacts/artifact-secret-send-retry.ts:954: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|810|未判定|送信失敗後の次回Scanner呼出しがcallbackなしで入力不正を返すケース。製品経路での発生可能性と代替の照合が不足|src/artifacts/artifact-secret-send-retry.ts:839、src/artifacts/artifact-secret-send-retry.ts:954: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|838|未判定|初回callback前の入力不正を再試行せず拒否するケース。製品の分離経路への到達条件と近い入力拒否テストの代替範囲が不足|src/artifacts/artifact-secret-send-retry.ts:954、tests/unit/awop-09-09-secret-scanner-retry.test.ts:678: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|860|残す|完了済みまたは配信不明の結果を別scopeや認可取消し後に再取得すると本文や応答を漏らし得る|src/artifacts/artifact-secret-send-retry.ts:153、src/artifacts/artifact-secret-send-retry.ts:175: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|991|残す|認可receiptのscope・認可状態・restore generationが変わった後のキャッシュ再利用は情報漏えいや古い完了結果を招く|src/artifacts/artifact-secret-send-retry.ts:153、src/artifacts/artifact-secret-send-retry.ts:184: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1071|残す|認可callbackの後にgenerationが変化すると古いキャッシュ内容を返し得る|src/artifacts/artifact-secret-send-retry.ts:165、src/artifacts/artifact-secret-send-retry.ts:168: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1113|未判定|Queueが認可変更による拒否を握りつぶす注入ケース。製品Queueでその応答が発生し得る条件の確認が不足|src/artifacts/artifact-secret-scanner.ts:1132、src/artifacts/artifact-secret-send-retry.ts:153: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1200|残す|検査中にrecordのProjectが変わると旧scopeで送信し得る|src/artifacts/artifact-secret-send-retry.ts:433、requirements/09-interface-and-artifacts.md:222: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1221|残す|opaqueな認可gateの認可中または検査中にProjectが変わると別対象への送信を許し得る|src/artifacts/artifact-secret-send-retry.ts:433、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1200: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1268|残す|単独scanの検査中にProjectが変わると後続送信に利用可能な古いproofを発行し得る|src/artifacts/artifact-secret-scanner.ts:1163、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1200: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1302|残す|検査中のrestore generation変更後にproofまたは送信を許すと復元前の結果を使用し得る|src/artifacts/artifact-secret-scanner.ts:1163、src/artifacts/artifact-secret-send-retry.ts:433: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1342|未判定|別Scanner発行proofへの差替えを注入するケース。製品構成でScanner差替えが起きる条件と近いproof検証テストとの差の照合が不足|src/artifacts/artifact-secret-scanner.ts:719、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1753: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1363|未判定|別Scannerの有効callbackを注入するケース。製品アダプターで差替えが発生する条件の確認が不足|src/artifacts/artifact-secret-scanner.ts:719、src/artifacts/artifact-secret-send-retry.ts:474: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1390|未判定|Scanner callback内でProjectを変更する注入ケース。製品callbackで変更し得る対象と1200行の検査中変更との差の確認が不足|src/artifacts/artifact-secret-send-retry.ts:433、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1200: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1415|未判定|有効なScanner callback外で古いproofを再使用する注入ケース。製品側でそのcallbackを保持・呼出し可能な経路の確認が不足|src/artifacts/artifact-secret-scanner.ts:794、src/artifacts/artifact-secret-send-retry.ts:413: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1581|未判定|送信処理が未完了のままScannerが先に応答する注入ケース。製品Scannerが先行応答し得る条件の確認が不足|src/artifacts/artifact-secret-send-retry.ts:488、src/artifacts/artifact-secret-send-retry.ts:908: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1625|未判定|送信失敗後にQueueが結果を破損する注入ケース。製品Queueが結果を置換し得る条件と1662行との代替関係の確認が不足|src/artifacts/artifact-secret-send-retry.ts:492、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1662: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1662|未判定|送信失敗後にScannerが不正結果または例外を返す注入ケース。実Scannerの到達可能性と1625行との代替関係の確認が不足|src/artifacts/artifact-secret-send-retry.ts:485、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1625: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1696|未判定|送信後に異なるproofを含むScanner応答を注入するケース。製品Scannerで結果不一致が発生し得る根拠が不足|src/artifacts/artifact-secret-send-retry.ts:494、src/artifacts/artifact-secret-send-retry.ts:926: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1733|未判定|分離経路のcallbackに別の発行済みproofを注入するケース。製品での分離経路の利用条件と1753行の代替範囲の確認が不足|src/artifacts/artifact-secret-send-retry.ts:864、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1753: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1753|残す|発行proofのコピーは受理し、本文・metadata・IDやproofの改変は拒否する。照合が壊れると未検査内容を送信し得る|src/artifacts/artifact-secret-scanner.ts:681、src/artifacts/artifact-secret-send-retry.ts:423: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1827|未判定|Scanner応答確定後に保持したcallbackを呼ぶ注入ケース。製品Scannerで遅延callbackが発生する条件の確認が不足|src/artifacts/artifact-secret-send-retry.ts:413、src/artifacts/artifact-secret-send-retry.ts:855: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1918|残す|単独scan・scanAndSend・sendScanned中にrecord依存認可が失効すると古いproofや送信を許し得る|src/artifacts/artifact-secret-scanner.ts:1031、src/artifacts/artifact-secret-scanner.ts:1163: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1964|未判定|全メソッドを包むScannerの正常送信と重複再生。製品でこのwrapper構成が必要か、同等の正常経路テストがあるかの確認が不足|src/artifacts/artifact-secret-composition.ts:112、src/artifacts/artifact-secret-send-retry.ts:175: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1987|未判定|wrapper越しの完了候補に別Scannerのproofを差し替えるケース。製品でその組合せが発生する条件と2102行の代替範囲の確認が不足|src/artifacts/artifact-secret-send-retry.ts:210、tests/unit/awop-09-09-secret-scanner-retry.test.ts:2102: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2019|未判定|送信後の不正Scanner応答により配信不明となり候補経路を拒否するケース。製品Scannerの不正応答可能性と2048行との代替関係の確認が不足|src/artifacts/artifact-secret-send-retry.ts:244、tests/unit/awop-09-09-secret-scanner-retry.test.ts:2048: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2048|残す|送信側例外は配信済みか不明であり、直接・候補・再検査経路から無条件に再送すると二重送信し得る|src/artifacts/artifact-secret-send-retry.ts:309、src/artifacts/artifact-secret-send-retry.ts:195: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2078|残す|不正な送信結果を配信不明と扱わなければ別のArtifact経路から二重送信し得る。例外を扱う2048行とは入力が異なる|src/artifacts/artifact-secret-send-retry.ts:320、tests/unit/awop-09-09-secret-scanner-retry.test.ts:2048: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2102|未判定|wrapperの参照先Scannerを完了後に切り替えるケース。製品で切替可能な構成と1987行との差の確認が不足|src/artifacts/artifact-secret-send-retry.ts:210、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1987: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2168|未判定|redaction adapterが保存候補・ID・本文・proofを差し替える注入ケース。製品redaction adapterの差替え可能性と各変種を代替するテストの確認が不足|src/artifacts/artifact-secret-send-retry.ts:222、src/artifacts/artifact-secret-send-retry.ts:234: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2196|未判定|adapterが再検査の完了を待たずに戻る注入ケース。製品adapterで早期応答が起きる条件の確認が不足|src/artifacts/artifact-secret-send-retry.ts:709、src/artifacts/artifact-secret-send-retry.ts:724: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2230|未判定|wrapperが別Scannerのcallbackを入れ子にするケース。製品での組合せと1363行との差の確認が不足|src/artifacts/artifact-secret-scanner.ts:719、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1363: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2254|未判定|wrapped authorizerとcombined scanを異なるScannerに接続するケース。製品設定でこの構成が可能か確認が不足|src/artifacts/artifact-secret-scanner.ts:754、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1363: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2274|未判定|authorizerを持たないwrapped Scannerで正確な内容を検査し重複成功を返すケース。製品でこの構成が必要か、1964行などによる代替範囲の確認が不足|src/artifacts/artifact-secret-send-retry.ts:153、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1964: 読み取り照合
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2300|未判定|送信callbackから別Artifactを再帰送信するケース。製品senderが再帰送信する経路と並列Artifact処理の代替テストの確認が不足|src/artifacts/artifact-secret-send-retry.ts:280、src/artifacts/artifact-secret-send-retry.ts:444: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|260|未判定|不正なcomposition依存を初期化時に拒否するケース。製品の構成失敗時の期待と同じ依存検証を行う近傍テストの照合が不足|src/transport/transport-session.ts:848、src/transport/transport-session-guards.ts:87: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|293|残す|明示的に未送信の失敗では再試行し、無効化指定時はsessionを破棄する。誤ると再接続不能または無効sessionの再利用を招く|src/transport/transport-session.ts:763、src/artifacts/artifact-secret-send-retry.ts:450: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|311|残す|配送分類が省略された失敗は配信不明であり、sessionを保持しても同一Artifactを再送すると二重送信し得る|src/transport/transport-session.ts:237、src/transport/transport-session.ts:766: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|327|未判定|compositionが配信不明後にcallbackを再度呼び、成功または失敗を報告する注入ケース。製品compositionで矛盾したcallbackが起きる条件の確認が不足|src/transport/transport-session.ts:759、tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:311: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|350|残す|channel例外または不正結果は配送不明としてsessionを破棄し再送を止める必要がある|src/transport/transport-session.ts:227、src/transport/transport-session.ts:244: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|369|未判定|session無効化後にcompositionがcallbackを再呼出しし成功または失敗を報告する注入ケース。製品compositionでの発生条件と293行の代替範囲の確認が不足|src/transport/transport-session.ts:760、tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:293: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|433|残す|検査待ち中に元の本文やmetadataが変更されると検査内容と送信内容が食い違い、未検査データが送られ得る|src/transport/transport-session.ts:739、src/transport/transport-session-artifact.ts:18、requirements/09-interface-and-artifacts.md:222: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|477|残す|payload digest不一致を送信前に拒否しなければ送信内容とidentityの対応が崩れる|src/transport/transport-session.ts:750、src/transport/transport-session-artifact.ts:135: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|494|未判定|composition例外がtransport分類を装う注入ケース。製品compositionから同じ分類を持つ例外が出る条件と他の例外秘匿テストの照合が不足|src/transport/transport-session.ts:777、tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:511: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|511|未判定|channel未呼出しなのにcompositionが送信失敗を主張する注入ケース。製品compositionでその矛盾が生じる条件の確認が不足|src/transport/transport-session.ts:783、tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:525: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|525|未判定|実際のchannel失敗後にcompositionが別の拒否結果を返す注入ケース。製品compositionの故障として生じる条件と293行との代替範囲の確認が不足|src/transport/transport-session.ts:764、src/transport/transport-session.ts:783: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|538|残す|accessor・循環・失敗するproxyをsnapshot化する際、getter実行や例外詳細の露出を許すと秘密情報漏えいや処理不能を招き得る|src/transport/transport-session-artifact.ts:32、src/transport/transport-session-artifact.ts:69: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|550|残す|対応不能なsnapshot値を含む入力を送信前に拒否できなければ検査内容と送信内容の一致を保証できない|src/transport/transport-session-artifact.ts:31、src/transport/transport-session-artifact.ts:106: 読み取り照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|569|残す|Scannerが拒否したArtifactをchannelへ送ると検査不能またはSecret検出時の隔離要件に違反する|src/transport/transport-session.ts:783、requirements/09-interface-and-artifacts.md:224: 読み取り照合

## Findings

- 報告（未検証）: 観測: HEADは指定コミット8b19f239580201c5b686fb65d7850c9439cbde6fと一致し、git status --shortに出力はなかった。
- 報告（未検証）: 観測: 製品hostは実Scannerをcompositionに渡し、transport sessionがそのcompositionを利用する。参照: src/runtime/remote-cancel-production-host.ts:818、src/transport/transport-session.ts:756。
- 報告（未検証）: 未判定の主な理由は、テストが注入する異常adapter・wrapper・分離経路について、製品構成での発生可能性または具体的な代替テストの十分な比較を確認できていないこと。未判定は削除可能を意味しない。

## Follow-up

- 未判定ケースについて、公開adapter契約と製品での注入経路を確認し、削除候補には保持する代替テストの入力・観測結果を具体的に照合する。
