# AWOP-09-10-C1: 必須Audit Event受領・Project検索認可

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.4、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10、AC-13、AC-18、AC-20、AC-21
- 親チケット：AWOP-09-10
- 依存：AWOP-09-10-C0、AWOP-02-07、B-04 Revision 1

## Write Scope

- `src/control-server/audit/audit-event-ingress.ts`
- `src/control-server/audit/audit-event-query.ts`
- `src/control-server/persistence/audit-event-store.ts`のC1検索Port追加部分だけ（C0のAppend契約・永続化境界は変更しない）
- `src/app/api/projects/[projectId]/audit/`
- `tests/unit/audit-event-ingress.test.ts`
- `tests/unit/audit-event-query.test.ts`
- `tests/integration/awop-09-10-audit-ingress-search.test.ts`
- `tsconfig.awop-09-10-c1.json`
- `src/control-server/audit/audit-event-contract.ts`のimport specifier互換修正だけ（挙動、契約、設定構造は変更しない）
- `src/control-server/audit/audit-event-query.ts`のimport specifier互換修正だけ（挙動、契約、設定構造は変更しない）
- `src/control-server/persistence/audit-context.ts`のimport specifier互換修正だけ（挙動、契約、設定構造は変更しない）
- `src/control-server/persistence/project-context.ts`のimport specifier互換修正だけ（挙動、契約、設定構造は変更しない）
- `src/shared/contracts.ts`のimport specifier互換修正だけ（挙動、契約、設定構造は変更しない）
- `src/shared/structured-logging.ts`のimport specifier互換修正だけ（挙動、契約、設定構造は変更しない）
- `src/shared/correlation-context.ts`のimport specifier互換修正だけ（挙動、契約、設定構造は変更しない）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-10-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/control-server/audit/audit-event-contract.ts`の契約・業務処理、C0のMigration、既存のAppend処理、Project Scope実装の挙動、`src/auth/**`、09-01-C1の認証境界、Domain業務処理、Invite lifecycle、共有`tsconfig`、`package.json`はRead Scopeとする。ただし、上記Write Scopeに明記した既存Audit／Project Scope／Shared Moduleのimport specifierだけは、Next／Turbopack互換のために変更してよい。未受入のDomain接続を先取りせず、C1のIngress／Query Portへ注入するFixtureまたはMockで検証する。

## 目的

C0のAppend-only Storeへ要件16.4の必須Eventを各Domainから受け付け、Project権限付き検索と詳細取得を提供する。

## 対象

- [x] 認可拒否、Credential失効、Git操作、Artifact共有、Cancelを含む必須Eventを受け付ける
- [x] Domain入力をC0共通Schemaへ正規化する
- [x] Project権限付きのAudit検索を実装する
- [x] Audit詳細取得で対象ProjectとEntityの存在を秘匿する
- [x] 検索に必要なIndex利用と絞り込み条件を検証する
- [x] Domain Event入力からSecret、Token、Raw Payloadを除外する
- [x] B-04のArtifact lifecycle Event（予定化、解除、成功、失敗、再試行）を正規化して受け付ける
- [x] 添付本体削除後の必須MetadataとAudit EventをProject Scope付きで検索できる

## 対象外

- Audit Eventの更新・削除
- 汎用BI／分析基盤
- B-04のProject削除時Policyを変更すること
- B-07 Revision 1で承認済みの外部Provider選択を変更または追加すること
- B-07承認を根拠にした契約、購入、Account／Resource作成、Credential発行、Data Upload、外部設定変更、削除

## 受け入れ条件

- [x] 要件16.4の必須Eventを共通Schemaで追跡できる
- [x] 他ProjectのAuditと対象Entityの存在を取得できない
- [x] 検索・詳細取得がProject権限を必須とする
- [x] Secret、Token、Raw Payloadを記録しない
- [x] B-04 lifecycle AuditをProject存続中保持し、未定義のDownload／Exportや復元UIを検索・詳細画面へ追加しない

## 検証

- [x] 必須Eventの契約Test
- [x] Project Scope付き検索のIntegration Test
- [x] 他Project、未認可User、Secret／Raw Payloadの否定Test
- [x] B-04 lifecycle Event、削除後Metadata、Project存続中保持のIntegration Test

## Coordinator PR CI再開（2026-09-02）

- PR #71のBuildがNext／Turbopackで失敗した。新規Audit Routeから到達する`audit-event-query.ts`、`audit-event-contract.ts`、Project Scope／Shared Moduleのalias importに`.js`を付けた指定があり、TypeScriptのBundler解決とは異なりNextが実在する`.ts`を解決できない。
- 本再開では、Audit Route依存グラフに限ったimport specifierの互換修正を行う。業務ロジック、C0契約、Schema、Migration、認証境界、`package.json`、新しいTicket固有設定は変更しない。
- これは作業途中のCI修正であり、外部Blockerとして扱わず`IN_PROGRESS`を維持する。

## 実装メモ

各Domainへ独自Audit Tableを作らず、C0の共通Storeへ正規化して追記する。検索機能は初期要件に必要な絞り込みへ限定し、B-04のProject削除時Policyは別Decisionへ委ねる。B-07 Revision 1でVPS、Domain Registrar、外部Backup Providerの選択条件は承認済みであり、外部Backup先はAmazon S3 Standard東京（Region code `ap-northeast-1`）とする。C1は外部操作を実行せず、契約、Resource作成、Credential発行、Data Upload、外部設定変更をAuditへ記録または開始する場合も、対象Resource、送信Data、費用、副作用を示した個別明示承認を前提とする。

## Coordinator開始ゲート（2026-09-02）

- AWOP-09-10-C0、AWOP-02-07-D0／D1、B-04 Revision 1の承認を確認済みである。
- AWOP-02-07親のAcceptanceはBrowser／Runner／Queue／Artifactをまとめて閉じる集約Gateであり、C0共通Audit契約と受入済みBrowser Project Scopeを使う本C1のIngress／検索境界の開始を止めない。
- 未受入のAWOP-02-07-D2／D3、Domain側のAudit発火元、Runner Credential／Transport wireは、注入Portまたは固定Fixtureで検証する。C1でCredentialをmint・再認証せず、Queue／Artifactの未受入実装を追加しない。
- Audit EventはC0の共通Schema・安全Metadata・B-04 lifecycle分類へ正規化し、検索・詳細取得はProject Scope認可を先に行って未認可Project／Entityの存在を秘匿する。

## Coordinator受入確認（2026-09-03）

- attempt-01、attempt-03、attempt-04のWorker Summaryと実差分を照合し、Write Scope内の実装、Acceptance Criteria、局所Validationを確認した。
- PR #71の更新後Headで、Lint、Unit Test、Typecheck、Buildがすべて成功した（CI run 492）。
- 上記により、本TicketをDONEへ遷移させる。

## Coordinatorレビュー再開（2026-09-03）

- PR #71の監査可視性を要件03 §6.3、要件02 §4.5と照合した結果、`PROJECT_VIEW`だけでProject内の全Audit Eventを返す現状は、承認前の非公開Requestの存在を同一Projectの他Userへ推測可能にするため、受入判定を再開する。
- 非公開RequestのAuditは、他Userに対して未指定検索、`subjectKind=REQUEST`、`subjectId`指定のいずれからも除外する。詳細取得も、未存在と同じ404で返す。Requester本人の非公開Request Auditは取得でき、通常のProject公開Auditは従来どおりProject閲覧者へ返す。
- 修正はC1のAudit Query／Route／TestのWrite Scope内で行い、C0 Schema・Append境界、共有Permission catalog、`src/auth/**`、#69／#70のファイルは変更しない。必要なUser単位の可視性判定はQueryへ注入するResolverまたはC1内の明示的分類で実装し、新しい共有認可Operationは追加しない。
- 回帰Testとして、Requester本人の表示、同一ProjectのMember／Admin／Viewerからの未指定・`subjectKind`・`subjectId`検索の非表示、詳細404、通常Auditの表示を固定する。
- PR本文のHead SHAとCI実行番号は、修正後の最終HeadをCoordinatorが確認して更新する。

## Coordinator再受入確認（2026-09-03）

- attempt-05のWorker Summaryと実差分を照合し、C1 Write Scope内でRequest AuditのCollection／Detail可視性Resolver、Requester／Member／Admin／Viewer回帰Test、通常Audit表示を確認した。
- Coordinator側でC1 Typecheck、対象ESLint、Audit Query／Ingress／検索・詳細Integration Test、`git diff --check`を再実行して成功した。Worker実行の`npm run build:web`も成功している。
- 最終Head `45e874f1019fe213bf90f7716b312b98340ca079`に対するPR CI run 498で、Lint、Typecheck、Unit Test、Buildがすべて成功した。
- 非公開Request Auditの存在秘匿と通常AuditのProject閲覧を両立できることを確認したため、本Ticketの`DONE`を維持する。

## Coordinatorレビュー再開（2026-09-03、検索件数・sequence秘匿）

- PR #71の再レビューで、前回追加したRoute後段のVisibility FilterがStoreの`take(limit)`適用後に実行されるため、非Requesterが`limit`を変えたときの件数・位置の差から非公開Request Auditの存在を推測できることを確認した。これは要件03 §6.3の「他のProject参加者には未承認Requestの存在も表示しない」および要件02 §4.5の存在秘匿に反する。
- Audit StoreのProject単位monotonic `sequence`をそのまま外部レスポンスへ返すと、Visibility Filter後のsequence gapからhidden Eventの存在を推測できる。raw Project sequenceを外部境界へ出さず、公開検索の件数・順序・ページングがhidden rowに依存しない契約へ修正する。
- この再開はレビュー指摘への継続修正であり、外部Blockerではない。Ticketは`IN_PROGRESS`へ遷移してWorker実装を継続する。

## 再レビュー修正Scope（検索件数・sequence秘匿）

- `AuditEventStore.search()`またはC1 Query／RouteのRead境界で、Visibility判定をuser-visibleな`limit`より前に適用できるようにする。DB predicate、内部ページング、opaque cursorなど方式は実装上の最小構成を選ぶが、hidden rowの有無で公開結果の件数・位置が変わらないことを満たす。
- Project共通のraw `sequence`、またはhidden Eventの存在・位置を推測できる同等の連番をAudit APIレスポンスへ露出しない。内部のAppend／並び順に必要なC0 sequenceは変更せず、C1の公開Projectionだけを修正する。
- Requester本人は非公開Request Auditを従来どおり取得でき、同一ProjectのMember／Admin／Viewerは未指定、`subjectKind=REQUEST`、`subjectId`指定、詳細取得のいずれでも非公開Requestの存在を推測できない状態を維持する。通常のProject公開Auditの検索結果は維持する。
- 変更はC1のAudit Query／Store検索Port／Audit Collection・Detail Route／C1 TestのWrite Scope内に限定する。C0 Schema・Append境界、`src/auth/**`、共有Permission catalog、#69／#70のファイル、`package.json`、共有`tsconfig`は変更しない。

## 再レビュー修正受け入れ条件（検索件数・sequence秘匿）

- [x] Visibility判定がuser-visibleな`limit`より前に適用され、hidden Request Auditの有無で同じ公開Audit集合の件数・位置・ページング結果が変わらない
- [x] `limit=1/2/...`の変更、未指定検索、`subjectKind`／`subjectId`指定のいずれでも非Requesterがhidden Request Auditの存在を推測できない
- [x] 公開レスポンスにProject共通monotonic `sequence`の値またはgapが残らず、Requester本人の非公開Audit表示は維持される
- [x] 非公開Requestを途中へ挿入したFixtureと挿入しないFixtureで、非Requesterの公開検索結果が同一になる回帰Testがある
- [x] 通常のProject公開Auditと既存のRequester／Member／Admin／Viewer可視性、詳細404、Project Scope／Secret-safe境界が回帰していない

## 再レビュー修正検証（検索件数・sequence秘匿）

- [x] C1対象Typecheck、対象Lint、Audit Query／Store／Route Unit・Integration Test、`git diff --check`を実行する
- [x] hidden rowを含む／含まないFixture、複数`limit`、Requester本人と非Requester、公開Auditの結果およびレスポンスProjectionを検証する
- [x] Repository全体Full CheckはPR CI／Integration Gateへ委譲し、同じ全体CommandをWorkerごとに重複実行しない

## Coordinator再受入確認（2026-09-03、検索件数・sequence秘匿）

- attempt-06の`completed` ReportとSummaryを確認し、変更はC1 Write Scope内（Query、Store検索Port、Collection Route、C1 Test）で、C0 Append境界、共有認証・Permission、#69／#70、共有設定を変更していないことを確認した。
- QueryがStoreの内部ordered pageを順次取得し、各RecordのVisibility判定後に公開limitを満たす実装であること、同一Projectのhidden Request挿入前後・複数limit・未指定／subjectKind／subjectId検索の公開結果比較Testがあることを確認した。
- `serializeAuditEventView()`からProject共通monotonic `sequence`を除去し、Collection／Detail APIのRequester／非Requester境界と通常Audit表示が維持されることを確認した。
- Coordinator側でC1 Typecheck、対象ESLint、Unit 7件、Integration 6件、`git diff --check`を再実行して成功した。Worker側のWeb Typecheck／Build、repository remaining Typecheck／Buildも成功している。
- 修正Code snapshot `6f568be7019fd9378567da2be7da71bf8955f464`に対するローカル受入条件を満たした。Repository全体Full CheckとPR CIはPush後の最終Headで統合Gateとして確認する。
- 上記により、PR #71の今回のHigh指摘に関するC1修正を受入可能と判定する。

## Coordinatorレビュー再開（2026-09-03、CONTRACT公開境界）

- PR #71の全面再レビューで、`resolveAuditEventVisibility()`が`subjectKind === "REQUEST"`だけをResolverへ渡し、`CONTRACT`を含む他のSubjectを無条件にProject公開していることを確認した。
- `CONTRACT`はC0共通Audit Schemaの正式なSubject分類であり、要件09 §16.4はTask Contractの作成・承認・再承認を監査対象とする。要件03 §6.3はTask Contract承認前のRequestとContractをRequesterだけへ公開し、他のProject参加者へ未承認Requestの存在を表示しない。要件02 §4.5のProject Scope存在秘匿も同じ境界を要求する。
- このまま後続Domainが承認前Contract Auditを`subjectKind: "CONTRACT"`で追記すると、Member／Admin／ViewerへContract ID・活動が表示され、非公開Requestの存在を別Subjectから推測できるため、前回受入を再開する。これは外部BlockerではなくC1の継続修正である。

## 再レビュー修正Scope（CONTRACT公開境界）

- C1のAudit Query／Collection・Detail Routeの可視性境界を、`REQUEST`だけの特例から、承認前にProject公開してはならないSubjectの明示的分類へ修正する。少なくとも`CONTRACT`は関連Request／Contractの承認状態をserver-ownedなResolver情報で判定し、承認前はRequester以外から隠し、承認後はProject閲覧者へ公開する。
- 未知または非Project-publicなSubject分類がProject公開を迂回できないよう、分類漏れはfail-closedとなる契約を選ぶ。Clientの検索条件、Subject ID、Audit Metadataだけを可視性の認可根拠にしない。
- 変更は既存のC1 Write Scope内（Audit Query、Audit Collection／Detail Route、C1 Unit／Integration Test）に限定する。C0 Schema・Append境界、`src/auth/**`、共有Permission catalog、#69／#70の実装、Domain接続、共有設定は変更しない。#70のComposition Rootで実Resolverを接続する作業は別Integration Gateとして扱う。

## 再レビュー修正受け入れ条件（CONTRACT公開境界）

- [x] 承認前`CONTRACT` Auditが同一ProjectのMember／Admin／Viewerの未指定、`subjectKind=CONTRACT`、`subjectId`検索から除外される
- [x] 承認前`CONTRACT`の詳細取得は未存在と同じ404になり、Requester本人は取得できる
- [x] 承認済み`CONTRACT` Auditは同一Projectの閲覧権限者へ表示される
- [x] hidden Contractを途中へ挿入しても、非Requesterの複数`limit`検索結果、件数、順序、公開Projectionから存在を推測できない
- [x] `REQUEST`、通常のProject公開Audit、Project Scope、Secret-safe、Resolver異常時の既存境界が回帰していない

## 再レビュー修正検証（CONTRACT公開境界）

- [x] C1対象Typecheck、対象Lint、Audit Query／Route Unit・Integration Test、`git diff --check`を実行する
- [x] 承認前／承認済みContract、Requester／Member／Admin／Viewer、未指定／Subject絞り込み／詳細、複数`limit`の回帰を検証する
- [x] Repository全体Full Checkは最新`origin/main`を含む最終SnapshotのPR CI／Integration Gateで確認し、Workerごとに重複実行しない

## Coordinator再受入確認（2026-09-03、CONTRACT公開境界）

- attempt-07のcompleted Report／Summaryと実差分を照合し、変更はC1 Write Scope内のAudit QueryとC1 Unit／Integration Test、Summaryだけであることを確認した。C0 Schema・Append境界、認証・Permission、`src/auth/**`、#69／#70、共有設定には変更がない。
- `REQUEST`／`CONTRACT`をResolver必須、その他の既知Subjectを明示的なProject-publicとして分類し、未知SubjectはProject-publicへフォールスルーせず invariant errorへ収束する実装を確認した。承認状態はClient入力・Subject ID・Audit Metadataではなく、server-owned Resolverへ委譲されている。
- 承認前Contractの未指定／`subjectKind`／`subjectId`検索、詳細404、Requester表示、Member／Admin／Viewer非表示、承認済みContract表示、hidden rowの複数limit・公開Projection不変の回帰Testを確認した。
- Coordinator側でQuery Unit 7件、Audit ingress/search Integration 6件、C1 Typecheck、Web Typecheck、対象ESLint、`git diff --check`を実行して成功した。
- 最新`origin/main`（#69統合済み`b57cb7a4`）をPR branchへ`7450b1b`として取り込み済みである。Repository全体Full CheckとPR CIは、最終HeadをPushした後のIntegration Gateで確認する。
- 上記により、CONTRACT公開境界のC1受け入れ条件を満たしたため、Ticketを`DONE`とする。#70 Composition Rootの実Resolver接続とsmokeは、レビュー記載どおり別Integration Gateとして扱う。
