# decision-review-cp-api-projection-applied 実行Summary

- Task: decision-review-cp-api-projection-applied
- Worker: slot-1
- Attempt: cdb0a7c1-ae41-4e01-b566-69686b202d09
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T14:30:42.157Z

## 実行結果

指定された直前版と現行版の差分を読み取り専用で照合した結果、今回の変更による挙動上の回帰は確認されなかった。以前のレビュー指摘の要約は評価できたが、ユーザーの訂正全文、以前のレビュー原文、228件・318件の比較内容は提示されておらず、詳細な解消確認と比較範囲の検証は未完了。

## 変更Path

- なし

## 検証

- shasum -a 256（指定された現行版と直前版の2ファイルずつ）: Draft現行 e24bd3b9fb2b84b141ee88a5797c6c4583eaf01e0b6fab95aa50e157bc458642、直前 84e950acb9749228c2633e85f713be8299a2ffbe65c483772a7a5119c06c1293。Membership現行 f5039c9990a4b343d05487ac89d383c95f049c9dfdafd5ce551bfefd5eb48350、直前 42344d590b2676acf6bf936367307e30886ccd844ac0d5385702f97e9a2c0911。指定値と一致。
- diff -u（各ファイルの直前版と現行版）: 全変更箇所の条件、評価順、出力構築を目視比較。テスト、ビルド、DB、ブラウザ、ネットワークは実行していない。

## Findings

- 報告（未検証）: 挙動比較: src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:448 と :525 のDraft条件、および :482 と :589 のHistory条件は、元の各operandと短絡順を維持する。事前のdescriptor読み取り、Project・Draft親の照合、各失敗時のnull、出力フィールドの順序、Object.freezeも変更されていない。
- 報告（未検証）: 変化するdescriptor: route-shared.ts:458 のroot versionは、数値型、safe integer、負値比較の順に3回読み、成功時の出力で4回目を読む。3回目がundefinedやNaNなどに変わると `!(value < 0)` はtrueとなるが、元の拒否条件 `value < 0` と同じ結果である。出力時に値が変わる可能性も直前版から存在しており、今回の回帰とは判断しない。
- 報告（未検証）: Membership: src/app/api/projects/[projectId]/members/route-implementation.ts:349 と :378 では、全descriptorを先に読む順序、Project不一致の拒否、identity・role/state・version・creatorの検査順を維持している。spread後のキー順は元のuserId、displayName、roleKey、status、version、isProjectCreatorと同じで、結果はfreezeされる。
- 報告（未検証）: 保守性と以前の指摘: Draftのsource識別子とroot versionは別々の名前付き検証に所有され、両者の間にlifecycleとactorsを置くのは元の読み取り順を維持するためである。root versionが呼び出し位置として離れる制約は残るが、無名の混在guardには戻っていない。lifecycle、actors、History identity/lifecycle、日時・contentにも区切りがある。以前の順序を誤記したコメントは対象の変更箇所には見当たらない。Membershipの一度限りの2 helperはidentityとrole/stateを明示する一方、追加の移動と一時オブジェクトを要するため価値は限定的であり、削除や追加抽象化を必須の修正とは判断しない。以前のレビュー原文を確認できないため、指摘1〜3の全文に対する解消は断定できない。
- 報告（未検証）: 既存テストの限界: tests/project-members/awop-09-19-c16-membership-read.test.ts:63 は正常な一覧、:112 と :199 は認可拒否・不正な認可結果を確認する。tests/baseline-analysis-api/route.test.ts:560 のdescriptor順テストはinitial-analysisの応答を対象とし、:804 はDraft内容のProject境界を扱う。これらから、今回の3 projectionについて変化するdescriptor、出力順、freezeの全組合せが保護されているとはいえない。
- 報告（未検証）: 比較報告の限界: Worker申告の現行Protocolによるstrict compile・lint・27 tests・228比較、およびCoordinator申告の旧Protocol snapshotでの318比較は、実行記録やケース一覧を確認していない。件数だけでは対象operand、短絡、3回目のroot version読み取り、出力時の変化を網羅した証拠にならず、318比較は現行Protocolの検証にも代用できない。
- 報告（未検証）: DBとブラウザの最終確認は本レビューでは別途未実施。対象差分の静的比較から実DBや画面での結果を推定していない。

## Follow-up

- ユーザーの訂正全文、レビュー00198d9bの原文、および228件・318件の比較対象と結果を提示し、各指摘とdescriptorケースを照合する。
