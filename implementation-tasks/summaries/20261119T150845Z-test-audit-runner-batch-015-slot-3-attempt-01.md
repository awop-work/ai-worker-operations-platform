# test-audit-runner-batch-015 実行Summary

- Task: test-audit-runner-batch-015
- Worker: slot-3
- Attempt: 1545302b-fc72-4646-b20c-53b3571eee2e
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:08:45.209Z

## 実行結果

静的監査: 4ファイル、テスト宣言17件、登録される実行ケース44件。一次分類はA 38、U 6、B/C/D/E/F 0。実行せず、先行監査分類は使用していない。Aは重要な統合境界を保持する暫定判断であり、全テスト集合における絶対的な一意性を証明したものではない。

## 変更Path

- なし

## 検証

- 静的読取: 対象4テスト、provider fixture、unit parser tests、package.json、tsconfig.test.json、.github/workflows/ci.yml、requirements: 宣言と生成パラメータを手動確認。テスト・ビルド・外部接続は未実行。

## Findings

- 報告（未検証）: 実行経路: package.json:15-16,21-23 は通常の npm test を unit のみに限定し、別の integration script で対象4ファイルを収集する。tsconfig.test.json:2-8 は tests/**/*.ts をコンパイル対象とする。.github/workflows/ci.yml:17-18,72-95 は self-hosted macOS ARM64 上で integration を実行し、skip も失敗扱いにする。runner-native-cli-path.test.ts:7 は非Darwinのみskipで、CI条件上は実行対象。前段失敗やrunner利用不能の可能性はあるが、恒常的に実行不能というDの根拠ではない。実行状況とテスト価値は別軸で重なり得る。
- 報告（未検証）: 基準: 提供された開始時 git 状態は ceec19c で指定 baseline ceec19caf5a86c11c8bd5c9709473338aa5586ae と短縮表記が一致する。現在のHEADや作業ツリーの再検証はしていないため、以降の変更の有無は未確認。
- 報告（未検証）: request-impact-analysis.test.ts:102、2件 A: CODEX／CLAUDE_CODE。それぞれ実CLI互換の子プロセスfixtureを経由し、Map/graph結果の一致、再起動後の同一結果replay、実行1回、元ソース不変、workspace削除、不要なdecision/progress非送信を検査。fixture tests/fixtures/request-impact-analysis-provider.ts:23-63 はprovider別引数、入力snapshotと応答形式も検証する。
- 報告（未検証）: request-impact-analysis.test.ts:122、8件 A: provider={CODEX, CLAUDE_CODE} × name={foreign Map reference, escaping relative path, absolute path in explanation, text instead of impact}。各不正応答でSAFE_STOPPED、子プロセス1回、workspace削除、impact非送信。unit/request-impact-analysis.test.ts:53-72にも一部入力のparser拒否はあるが、結果配送・cleanupの同じ境界までは検査しないためB/Eと断定しない。
- 報告（未検証）: request-impact-analysis.test.ts:130、2件 A: CODEX／CLAUDE_CODE。Map欠落時、空impactsと明示的limitationを含むfixture応答が成功して保持される。モデルが自ら適切なlimitationを推論することまでは検査しない。
- 報告（未検証）: request-impact-analysis.test.ts:139、4件 A: provider={CODEX, CLAUDE_CODE} × {provider failure, bounded output overflow}。異常終了／出力上限超過でsafe stop、1回実行、cleanup、impact非送信。
- 報告（未検証）: request-impact-analysis.test.ts:150、4件 A: foreign owner、stale session、revoked registration、revoked consent。各事前権限・世代・同意失効でSAFE_STOPPEDかつprovider実行ゼロ。
- 報告（未検証）: request-impact-analysis.test.ts:162、1件 A: direct local CLIからmanual operationを開始してもtrusted claimを迂回できず、SAFE_STOPPEDかつprovider実行ゼロ。
- 報告（未検証）: request-impact-analysis.test.ts:169、2件 A: CODEX／CLAUDE_CODE。64KiB超Mapの末尾nodeと長い会話・追加contextをprivate detailから読めること、結果一致、1回実行、cleanupを検査。
- 報告（未検証）: request-impact-analysis.test.ts:185、1件 A: provider準備中に同意を失効させ、実行1回後でもimpactを配送せずSAFE_STOPPED。
- 報告（未検証）: request-impact-analysis.test.ts:193、1件 A: detail読取後に停止し、実行中処理のSAFE_STOPPEDとprivate workspace削除を確認。
- 報告（未検証）: request-impact-analysis.test.ts:209、5件 A: snapshot-secret、additional-secret、additional-absolute-path、stdin-resource-guard、full-request-resource-guard。それぞれ秘密値、絶対path、入力サイズ上限を含む異なる入力で実行前safe stopとprovider実行ゼロ。
- 報告（未検証）: request-impact-analysis.test.ts:221、1件 A: 状態を変えるtoJSONを持つ追加contextを一度だけserializeし、検証した値で成功しworkspaceを削除する。二重serializationによる検証と利用の不一致を検出する。
- 報告（未検証）: request-impact-analysis.test.ts:231、2件 A: quoted additional key、escaped JSON in snapshot description。秘密情報表現の双方でPAYLOAD_INVALID、provider実行ゼロ、workspace親未作成を検査。
- 報告（未検証）: request-impact-analysis.test.ts:253、2件 A: CODEX／CLAUDE_CODE。空の秘密placeholderと通常説明を含む追加情報が拒否されず成功しworkspaceを削除する。
- 報告（未検証）: request-impact-analysis.test.ts:264、6件 U: provider={CODEX, CLAUDE_CODE} × unavailableReason={NOT_ANALYZED, DRAFT_PENDING_CONFIRMATION, CONFIRMED_MAP_UNAVAILABLE}。各理由を含むsnapshotが子プロセスに渡り、対応する固定fixture応答とソース不変・実行1回・cleanupを検査するが、応答はfixtureで事前指定されるため理由別の正しい推論は証明しない。unit/request-impact-analysis.test.ts:83-89は理由別instruction文言を検査するが、同一の実ファイル読取境界ではなくB/Eの証拠として不十分。
- 報告（未検証）: runner-availability-sync.test.ts:13、1件 A: 実Gitと永続binding、installed service、HTTP mockを用いる1登録ケース。未設定、同意記録後のmanual pause、503後retry、safety stop、remote変更を順に確認し、live session共有、送信情報の局所path・owner非漏出、明示resumeなし、Git状態維持を検査。複数modeはループ登録ではなく単一ケース内の複数assertion。
- 報告（未検証）: runner-native-cli-path.test.ts:7、1件 A: macOSでSwift native hostをコンパイルし、別cwdからPATH検索と相対path経由で連鎖symlinkを解決してbundle entrypointと引数を渡す。2コマンドは単一登録内の反復であり、実Nodeはechoに置換されている。
- 報告（未検証）: runner-repository-setup.test.ts:13、1件 A: 実Git・file bindingを使い2回authorize後の再生成storeによるread-only解決、nested root／remote／branch不一致の拒否、送信localRoot非漏出、Git HEADと作業木不変を確認。HTTPはmock、2回authorizeは同一ケース内。
- 報告（未検証）: 集計根拠: request-impact-analysisは14宣言・41ケース、残り3ファイルは各1宣言・1ケース。内部forはテスト登録を増やさない。Fのobsolete／到達不能を証明する互換性・動的参照調査は実施していない。B/Eは具体的に一致する代替境界を確認できず付与しない。

## Follow-up

- なし
