# ADR 0006: Project/Membership監査とMap Version 0の所有境界

- 状態: Accepted
- 日付: 2026-08-27
- 対象: AWOP-02-02、AWOP-08-01
- 承認: 利用者の構成承認を受けたCoordinator決定
- 関連: [ADR 0002](./0002-database-table-definitions.md)、[要件02](../../requirements/02-project-access.md)、[要件08](../../requirements/08-maps.md)

## 背景

W4ではProjectとMembershipの永続化、およびMapの最小Schemaを実装する。既存SchemaはProjectを各Recordの分離境界としており、MapVersionはRepository、基準Commit、Source Digestを必須にしている。一方、新規ProjectにはRepository登録前の空のVersion 0が必要である。

Membershipの変更を監査する責務と、Audit Eventの保存・検索・閲覧認可を同じ実装へ入れると、Project/Membershipの責務と共有Auditの責務が混ざる。Map Version 0にダミーRepositoryや空文字のCommitを入れると、既存のRepository-bound契約を壊し、空の初期状態と実際の解析結果を区別できなくなる。

## 決定

### 1. Project/MembershipとAuditの境界

AWOP-02-02のMembership RepositoryはMembershipの作成、Role変更、退出を所有する。変更時は、呼び出し元Transactionから注入された狭い`MembershipAuditAppendPort`へ、不変で検証済みの監査入力を渡す。

このPortは、監査行の直接Insert、Project単位のSequence採番、検索、閲覧認可を持たない。Audit Eventの保存Adapter、Append-only制約、Sequence、検索、認可はAWOP-09-10が所有する。Membership側がAudit TableやAWOP-09-10の内部実装へ直接依存してはならない。

Membership変更と監査Appendは同じDatabase Transactionに含め、Appendが失敗した場合はMembership変更もCommitしない。監査入力にはActor、Project、対象Membership、Event種別、結果、Payload Digestまたは安全なMetadataだけを渡し、Token、Credential、Raw Payload、絶対Pathを渡さない。

W4で確定するEvent種別はMembership作成、Role変更、退出である。通常のMembership参照を監査Eventとして記録するかは現行要件で確定していないため、AWOP-02-02-D1では推測実装しない。参照監査が必要になった場合は、保持期間、検索目的、閲覧権限を含む別のDecision Gateで確定する。

### 2. MapのProject-owned rootとVersion 0

Projectごとに一つのMap root/containerを持たせ、そのrootが空のBaseline Version 0を表す。Version 0はRepositoryが未登録でも成立し、ダミーのRepository ID、Base Commit SHA、Source Digestを保存しない。

既存の`MapVersion`が持つRepository、Base Commit SHA、Source Digestの必須性は変更しない。Repositoryに紐づく解析結果、Draft、Verified、Baselineの後続Versionは、このRepository-boundなMapVersionとして追加する。既存列をNullableへ変更したり、空文字をVersion 0のSentinelにしたりしない。

NodeはProject内のCanonical Recordとして一度だけ作り、意味が継続する限り同じ内部IDを使う。Versionごとの表示名・状態・所属はVersion側のmembership/snapshotで表し、TaskごとにNodeを複製しない。Taskとの関連は多対多のRelational Recordで表す。

Edge、Task Impact、Change Set、EvidenceのMap参照はRelational Foreign Keyで保持し、Project IDを含む複合参照で越境を拒否する。現行要件のEvidence参照は単一参照として実装し、複数IDをJSONへ詰める方式は採用しない。Evidenceは既存どおりTaskを必須とするため、初期解析のEvidenceはAWOP-08-04で明示的な解析Taskに関連付ける。

### 3. Versionの更新方法

Versionは既存Recordを上書きせず追記する。Version 0はProject作成時の空のroot、初期解析はDraft、確認済みの初期解析は次のBaseline Version、Task変更はPlannedまたはVerified、Remote基準Branchへの統合確認後に新しいBaseline Versionとする。過去Versionは履歴として不変に残す。

`versionNumber`はMap履歴、`version`は同一Recordの楽観的同時更新、`baseCommitSha`は解析対象Commit、`restoreGeneration`は復元世代を表し、これらを互いの代用にしない。

## 影響と未確定事項

- AWOP-02-02はD0の既存DB契約確認、D1のMembership lifecycleとAudit Port、D2のProject作成Transaction、D3のProject一覧へ分割する。
- AWOP-08-01はC0のSchema/Migration、C1のDomain制約、C2のDB整合性Gateへ分割する。
- Auditの業務Event一覧、通常参照の監査要否、保持期間、閲覧RoleはAWOP-09-10および決定Gateの対象であり、W4のMembership Repositoryが先取りしない。
- 初期解析の実行、Draft確定、Map Change Approval、Remote統合後の更新はAWOP-08-04以降で扱い、C0へAnalyzerやSupervisorの意味判断を持ち込まない。
