# scanner-baseline-compatibility-review-20261103 実行Summary

- Task: scanner-baseline-compatibility-review-20261103
- Worker: slot-3
- Attempt: 16255e88-ccfb-448e-9de1-b43e8f23b531
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T09:31:09.647Z

## 実行結果

読み取り専用でHEADとの差分、Scannerの認可・証明経路、本番Composition、指定要件を確認した。正規の完全ラップAdapterを拒否する新規互換性退行と、非同期認可の判定中に状態が変わる未解決の競合を確認した。広い差分全体の網羅的レビューには至っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; git diff HEAD -- 対象Scope: HEADは7ca261cbe1279c317f675046edb637a188f043cc。対象Scopeに多数の未コミット変更がある。
- shasum -a 256 対象ソース・要件: 主要ファイルのSHA-256を確認。値はfindingsに記載。
- テスト実行: 実行していない。指定契約に従い、書き込みやテスト用fixtureの作成は行っていない。過去attemptの成功報告は今回の独立した検証結果ではない。

## Findings

- 報告（未検証）: 【新規互換性退行】src/artifacts/artifact-secret-scanner.ts:870-884は、scanAndSendの全メソッドが転送ラッパーで、authorizeScopeがない場合、実Scannerの呼び出し前に拒否する。tests/unit/awop-09-09-secret-scanner-retry.test.ts:1805-1821も同じ正規転送Adapterについてcombined=trueでは送信0回、combined=falseでは送信1回と明示している。HEADのsrc/artifacts/artifact-secret-send-retry.ts:186-208は同じcombined Adapterを直接呼び出していた。これは旧契約で任意だったauthorizeScopeの有無によって有効な送信が失敗する変更である。
- 報告（未検証）: 【修復案と限界】同じScannerへの完全転送と、scanAndSendだけ別Scannerへ転送するAdapterは、呼び出し前のラッパー関数から発行元を識別できない。発行元照合を単に外す修正は、src/artifacts/artifact-secret-scanner.ts:894-918の所有者結合を弱める。既存のscanBeforeSend→sendScanned経路は発行済み証明を使えるが、combined経路をその方式へ変更するとQueue操作や失敗時の動作が変わるため、完全な振る舞い維持とは断定できない。信頼できる発行元CapabilityをAdapter契約に追加するか、この動作変更を明示的に選ぶ判断が必要である。
- 報告（未検証）: 【非同期認可の未解決事項】src/execution/execution-slots-queue.ts:125-144は非同期ゲートを再評価するが、任意のgateがrecordの許可値を読み取った後、Promiseの解決前に値が変わる場合、その判定を原子的に送信へ結合できない。src/artifacts/artifact-secret-send-retry.ts:307-319は判定後に送信する。前attemptの診断報告もこの反例を記録している。HEADもscan開始時の認可後に送信しており、認可と送信の原子性は新規退行とは確認できない。任意の非同期gateについて送信時点の失効を保証するには、バージョン付き認可や失効と送信を直列化する仕組みなど、gate側を含む契約が必要であり、再チェックの追加だけでは保証できない。
- 報告（未検証）: 【実際の本番構成】src/runtime/remote-cancel-production-host.ts:806-835はQueueと実Scannerを直接Compositionへ渡すため、上記の完全ラップAdapter拒否が既定の本番構成で発生する証拠はない。既定gateは同ファイル:432-472で登録状態を非同期に読み、opaque recordには依存しない。ただしtaskHostから別gateを注入できるため、任意の注入gateにも同じ性質を仮定できない。
- 報告（未検証）: 【重複結果の互換性】src/artifacts/artifact-secret-send-retry.ts:141-173は保存済み結果の返却にQueue発行のrecord-independent認可を要求する。src/execution/execution-slots-queue.ts:150-163,523-542により、従来の注入gateやauthorizeScopeを提供しないAdapterでは、最初の送信成功後も同じArtifactの再呼び出しは成功結果ではなくSEND_FAILEDとなる。HEADの同ファイル:98-105は保存済み成功を返していた。これは再送を避ける安全側の挙動だが、重複呼び出しの結果互換性は変わる。
- 報告（未検証）: 【確認した要件】specのrequirements/09-interface-and-artifacts.md:220-228は自動・手動Artifactの送信直前検査、検査不能時の隔離と送信禁止、必須Artifactの完了待ちを要求する。AWOP-09-08-R1はexact body／metadataに結合されたScanner成功を要求し、AWOP-09-09-C2はQueue内のscan→sendと失敗時のfail-closed、R2は実入口へのComposition、R3は同一Artifactの直列化を要求する。これらから、任意の非同期gateと送信の原子性までを既存保証として推定していない。
- 報告（未検証）: 【SHA-256: Runner】artifact-secret-scanner.ts=391127e39915e5a5327ef4c74dd571d8ad78c46b77e437bd0c5a7e2d3a4c6c3f; artifact-secret-send-retry.ts=6743d99b8b3a2451efdf94f80976d170a8bae9e210864a22bcc4a27a630eb416; artifact-secret-send-retry-support.ts=2f6a82a8f8241f57123cd11b1a2c3254be008a2efefb970beb2e5c9b509eec39; artifact-secret-composition.ts=6f28073b5a5ae9920ab08d901ba5c03ec6d792eab1846da5ffdeb83068c42c22; artifact-secret-redaction.ts=373616adbaef3a6f8b50b4afbb4190971d8ad30b9f00687ba737b6a5ea8bb70c; execution-slots-queue.ts=7fcfb3b8226abba5de82f461d7e478dc1d0e82c82282afc003c6ff43d24d821d; remote-cancel-production-host.ts=50a4337aa5d9138fd4e6f6f1c6a23c9c9325b9316c44ad5fdbe71b25d0aa9b9c; awop-09-09-secret-scanner-retry.test.ts=744af8d7937820d68bc7680a536eeaa5530c52830c8b7e23318cd0d5ae0551b6。
- 報告（未検証）: 【SHA-256: Spec】requirements/09-interface-and-artifacts.md=55d97d4e317d91a6a71052aba4cb347b33af81752bbd5c7cc7cd401f29b8f565; AWOP-09-08-R1=29c678ba7ae43dc545df8b7276d0b1b6e0ac19ef016014da476e9935e12dd570; AWOP-09-09-C2=bd99e0a725c999ddb0c26f6cf8f49521241e10f5717d7843b9608630476e5779; AWOP-09-09-R2=27ad7db029f5b9d280fbcf77815b6020fc456cbdc131a598a254ab492c7baf64; AWOP-09-09-R3=04d52e4f5855117e82eeb970f73054ca3878bb1698c73bb5e7177aa9a9edeeab; 指定前attempt Summary=8eee057c62916059411541e40aa7b7a59cfb9fb6e1b5a9c8eeac293ab117b309。

## Follow-up

- 完全ラップAdapterの互換性とScanner発行元の信頼境界を両立する契約、またはscanBeforeSend→sendScannedへの切替に伴う動作変更の受入を決める。
- 非同期認可の失効について、必要な保証時点とgate側の同期・バージョン契約を明確にする。
- 残るScanner、Queue、runtime差分と実consumerを継続レビューし、選択した修復について対象テストを実行する。
