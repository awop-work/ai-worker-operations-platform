# AWOP-02-12-C1: 作成者Roleの固定表示

- 状態：DONE
- 優先度：P1
- Group Branch：delivery/awop-02-12-creator-role-20261002
- Integration target：develop（Control Plane／Web）
- 見積もり：0.5人日
- 親：AWOP-02-12
- 所有Repository：awop-web
- 依存：AWOP-02-03（DONE）、AWOP-02-12-C0の固定API契約（実装受入は親Gate）

## Write Scope

- `src/app/project-settings/project-settings.tsx`
- `src/app/project-settings/project-settings-logic.ts`
- `src/app/project-settings/project-settings-api.ts`
- `tests/project-settings/`

## 目的・固定契約

GET membersの各Memberが必須boolean isProjectCreatorを返す固定契約で先行可能。ProjectMemberView／Parserへ反映し、作成者のRole編集操作を無効にして「プロジェクト作成者の権限は固定されています」と表示する。Actor本人かどうかでなくisProjectCreatorで判定し、操作Handlerも送信しない。通常MemberのRole変更と他の設定操作を保持する。Member APIのFixtureも更新する。曖昧な全Admin固定やUser入力によるCreator指定はしない。

## 受け入れ条件

- [x] booleanを検証して作成者のRole変更UIと送信を無効化し、固定理由を表示
- [x] 通常参加者のRole変更UI・送信を維持
- [x] 最小限の既存API／表示・interaction検証、型検査が成功

## Handoff

C0と固定契約で並行。実API統合はCoordinatorの親Gate。React Qualityとchoose-effective-testsを使う。無関係なRunner menu、依存取得、外部接続、Commit、正式Ticket／Summary変更は禁止。過度なmock Testを追加せず既存の近い検証を更新する。

## Coordinator受入

Reportと5ファイルの実差分を確認。必須boolean検証、Creatorのselect無効化・固定理由・Handler送信拒否、通常参加者変更を確認。Workerで型検査・Lint・43件成功。通常Webの別画面修正と3-wayで競合なく統合し、統合後型検査と既存API／logic／render計40件成功（別依頼で削除された追加Role UIの3件は統合Snapshotに存在しない）。一時出力先のModule解決失敗は正規の相対配置で復旧し、成功扱いにしていない。C0 APIとの整合は親Gateへ残す。

## PR引渡し

利用者のPR作成依頼により、受入済みGroupの対象差分を専用Delivery Branchで引き渡す。実装・局所検証時のGroup Branchはcoordination/awop-runner-download-20261001。MergeとStaging配置は含まない。
