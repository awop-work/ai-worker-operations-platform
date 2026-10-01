# AWOP-02-12: Project作成者の管理者Role固定

- 状態：DONE
- 優先度：P1
- Group Branch：delivery/awop-02-12-creator-role-20261002
- Integration target：develop（Control Plane／Web）
- 見積もり：1.5人日
- 依存：AWOP-02-02、AWOP-02-03（DONE）

## 目的

利用者はProject作成者の権限を変更不可に固定する修正を依頼した。作成者をPROJECT_ADMINに固定し、本人・別AdminのRole降格をAPIとWebで防ぐ。canonicalなProject.createdByUserIdが既存DBにあるため、新しいOwner RoleやSchema Migrationは不要。対象は管理用Roleの変更のみ。追加Role、退出・削除・Owner移譲、既存データの書換え、REQUEST_CREATOR廃止は今回へ混ぜない。

## 受け入れ条件

- [x] 保存済みProject作成者のMember／ViewerへのRole変更をAPIが拒否し、Membershipと監査等への副作用がない
- [x] 作成者本人・別Adminの操作を同じ規則で拒否する。別ProjectのUserを誤って作成者扱いしない
- [x] メンバー応答のisProjectCreatorをWebが読み、作成者のRole編集を無効にして固定理由を表示する
- [x] 他参加者のRole変更、既存の最後のAdmin保護・Session／Project／Version境界が成立する
- [x] 全子成果、必要最小限の認可・実DB・UI検証と差分をCoordinatorが受入

## 分割

C0：Control PlaneのMutation拒否とメンバーRead Model／APIのisProjectCreator。C1：WebのAPI検証とRole固定表示。公開共有Protocolにメンバー応答定義はないため、所有APIの局所契約を追加する。isProjectCreatorは必須boolean、Client入力を認可根拠にしない。

## 実行制約

既存Groupで非重複のCP／Web Scopeだけ変更。Runner C11と並行するが同じSourceを触らない。Workerが実装、Coordinatorが仕様更新と受入を行う。Commit・Push・PR・Deploy・外部接続・依存取得・実利用者DB更新は行わない。既存の別依頼差分を保持する。

## Coordinator親受入

C0とC1をともに受入。保存済みProject.createdByUserIdに基づくTransaction内の降格拒否と409変換、APIの必須isProjectCreator、Webの編集無効化・固定理由・送信拒否を実差分で照合した。本人と別Adminを同じ規則で拒否し、正常な他参加者操作と既存のVersion／Generation／最後のAdmin保護を保持する。

検証：API／認可Unit 22件とRead関連Unit 12件、専用DB lifecycle 5件とMembership／Invite読取3件が成功、DBテストskip 0。今回隔離Schemaを削除し残存0件。WebはWorker43件・通常Repository統合40件と型検査成功。Control Planeの通常Repository統合後Test型検査、両Repositoryの差分検査も成功。既存の別依頼の未Commit変更を保持して通常Control Plane／Webへ統合済み。

ローカルコードの受入完了。Commit／Push／PR／Staging Deployは実施していない。稼働中ブラウザ画面での実操作は未確認であり、DB・API・UIテストのEvidenceで受け入れた。

## PR引渡し

利用者のPR作成依頼により、受入済みGroupの対象差分を専用Delivery Branchで引き渡す。実装・局所検証時のGroup Branchはcoordination/awop-runner-download-20261001。MergeとStaging配置は含まない。

### 実装PR

- Control Plane [PR #125](https://github.com/awop-work/awop-control-plane/pull/125)、Head `07d5014`、develop宛て通常PR。
- Web [PR #29](https://github.com/awop-work/awop-web/pull/29)、Head `7c4396c`、develop宛て通常PR。
- 最新developから対象差分だけを抽出し、各PR Snapshotの型検査と差分検査が成功。配置はControl Planeを先に行う。Merge・Deployは今回実施していない。
