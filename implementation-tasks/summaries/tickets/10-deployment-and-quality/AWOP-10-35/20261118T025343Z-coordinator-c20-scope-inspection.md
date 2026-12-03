# Browser actor fixture の差分照合

- Worker: coordinator
- Outcome: 指定fixtureの差分照合を実施。正式受入は別途判定。
- Execution Repository: control-plane
- Updated At: 2026-11-18T02:53:43Z

## 照合結果

- 現行fixtureのSHA-256は `97cf4b469419f8838c40da80ef97073beee6790021b1bcb4ef87c0a2aaabea33`。Git基準版は `f8b017de518f9e96cefa49d41433984a9676b909cf75a94a2029bfac2f6f8051`。
- 現行差分を読み、同一ProjectのAdmin Role・ACTIVE Membership、Task Assignee、Project限定のMembership・Role・Automation Settings削除以外の変更がないことを確認した。既存4ケース、認可port、その他の削除順は差分にない。
- 既に受け入れた独立レビューも同じfixture差分と表示要件を確認している。対象はDBテストfixtureであり、この差分に画面・製品認可処理の変更は含まれない。

## 留保

- これは指定fixtureの差分確認であり、他の作業を含むリポジトリ全体の差分や、Hosted CI・実ブラウザE2Eの確認ではない。テストはこの照合で再実行していない。
