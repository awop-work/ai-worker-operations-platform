# control-map-snapshot-validation-review-20261112 実行Summary

- Task: control-map-snapshot-validation-review-20261112
- Worker: slot-1
- Attempt: 9c3a075d-f604-4fdc-bb19-9d84f9701972
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-12T10:11:42.925Z

## 実行結果

候補パッチによるSnapshot検証の受入値や通常のエラー挙動の変更は確認されませんでした。一方、既存のmappingとtransactionには、提示されたHEADからのエラー分類変更があります。その意図は提示資料だけでは判断できません。

## 変更Path

- なし

## 検証

- 指定ファイルと提示されたHEAD・候補パッチの読み取り比較: 完了。契約に従い、テスト、DB、Git、外部サービスは使用していません。

## Findings

- 報告（未検証）: 【候補パッチ】baseline-draft-repository-mapping.ts:27、54では、非nullableのidentifierは有効な文字列を返すか例外を投げ、integerは非負の安全な整数を返すか例外を投げます。したがってbaseline-draft-map-snapshot.ts:119、162、199の削除対象のnull・負数チェックには到達できません。追加されるoverloadは型宣言のみで、実行時の受入値を変えません。
- 報告（未検証）: 【候補パッチ】baseline-draft-map-snapshot.ts:125-158では各フィールドの解析順序が保たれ、project不一致、map kind、CURRENT状態、root versionの判定順序も実質的に同じです。nodeとedgeも全フィールドを解析した後にproject／version scopeを確認します。self-edgeは引き続きCALLSとIMPORTSのみ許可され、それ以外を拒否します。通常の保存データについて、受入値や最初に発生するエラーの変更は見当たりません。
- 報告（未検証）: 【分類変更】提示HEADのmappingは不正な保存値に対してコード付きのBASELINE_DRAFT_REPOSITORY_INVARIANT_VIOLATIONを投げますが、現在のbaseline-draft-repository-mapping.ts:20-83、93-180は同じメッセージの通常のErrorを投げます。直接呼び出しではエラー型とcodeが変わり、baseline-draft-repository-transaction.ts:273-277を通る場合はUNAVAILABLEに変換されます。例えば不正なDraft versionについて、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2814-2827は現在のUNAVAILABLEを期待しています。Snapshot側で直接発生するコード付きinvariantと混在します。
- 報告（未検証）: 【分類変更】提示HEADのtransactionはcodeがP2002／P2034の任意のオブジェクトをそれぞれSTATE_CONFLICT／VERSION_CONFLICTに変換していました。現在のbaseline-draft-repository-transaction.ts:273-277はPrismaClientKnownRequestErrorのインスタンスに限定するため、同じcodeを持つ他の例外はUNAVAILABLEになります。また同ファイル:259-269ではaudit appendの例外が常にUNAVAILABLEに包まれ、HEADでは通過し得たコード付きrepository errorやP2002／P2034も分類が変わります。
- 報告（未検証）: 【提案テスト】候補パッチはnullable値、両方の許可self-edge、scope違反、CURRENT／root version、不正identifierと負のversionを検証しており、変更箇所に関係する境界を押さえています。ただし不正保存値の検証はメッセージだけを比較するため、コード付きinvariantから通常のErrorへの分類変更を検出できません。複数フィールドが同時に不正な場合の評価順序、nullable項目のundefinedや不正値、整数の非整数・安全整数範囲外、禁止self-edgeと非self-edgeの対照も追加すると、挙動維持の証拠が強くなります。
- 報告（未検証）: 【必要な追加証拠】意図した分類を決めるには、保存データ破損に対してINVARIANT_VIOLATIONとUNAVAILABLEのどちらを公開するかの正本要件または承認済み決定が必要です。その上で、直接Snapshot読み取りとtransaction経由の各code、実際のPrisma P2002／P2034、同codeを持つ非Prisma例外、audit append例外の分類をそれぞれ検証し、mutation時のrollbackも確認するのが最小限です。HTTP上の影響は指定範囲に変換元の呼び出し側が含まれないため、断定できません。

## Follow-up

- 保存データ破損、Prisma以外の同一codeの例外、audit append例外について、維持すべきエラー分類を正本要件または承認済み決定と照合してください。
