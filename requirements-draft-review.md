# 共有型AI開発オーケストレーション基盤 要件定義ドラフト レビュー結果

> **本書は改善案であり、元要件を自動的に変更・確定するものではない。**  
> P0の縮小、公開延期、提供形態の変更、状態モデル、復旧方式、認証・認可方式などの選択は、本書だけでは確定しない。影響と選択肢を提示したうえで、明示的な決定を必要とする。
>
> 現行文書がA-01からA-16を「確定」と記載していることは確認できるが、本レビューは、その表記を利用者が実際に承認した証拠とは扱わない。文書内の状態表記と、明示的な承認・決定記録は区別する。

> 本レビューは分割前のDraft 0.3を対象としている。本文中の行番号リンクは当時の配置を示し、現在の分割文書とは一致しない。

- レビュー対象：[requirements-draft.md](./requirements-draft.md)
- 対象文書状態：Draft 0.3
- 対象文書更新日：2026-08-20
- レビュー日：2026-08-20
- 観点：内部整合性、分散実行と復旧、SecurityとPrivacy、要件の検証可能性、責任分界と運用UX、公開ベータの実現性
- 判定方針：重複する指摘は根本原因単位で統合し、反証された候補は欠陥として扱わない

判定の意味は次のとおりとする。

- **confirmed**：現行文面から具体的な不整合、終端不能、安全条件の欠落、または複数の非同値な実装が成立する
- **plausible**：広い一般規則から安全な解釈も可能だが、直接の不変条件または受け入れ条件が不足する
- **rejected**：現行文面の別規則によって失敗シナリオが閉じるか、別の要件方針を前提にした指摘である

## 1. 総評

Draft 0.3は、別Repositoryを`NO_CONFLICT`の十分条件にしないこと、Integration ConfirmationとMap Change Approvalの分離、Task ContractのApprovalとTask作成後のHuman Gateの分離、Runner Credentialの通常時lifecycle、Cancel時の中央側Action Matrixなど、主要な安全意図を大幅に具体化している。

一方、現行文書内でA-01からA-16を「確定」と記載し、それを基にData ModelとSecurity境界を設計するとしているにもかかわらず、次の境界はまだ閉じていない。

- Explore Task、Request取下げ、Remote統合後異常などの成功・失敗終端
- Backup復元をまたぐ旧Execution、Session、Credential、Commandの失効
- Approvalを不可変なTask Contract Versionへ結び付ける規則
- 検証内容からCommit、Remote統合、Map更新、DONEまでの機械的同一性
- Cancel後の後発MergeおよびRemote統合済み・DONE不能状態の回復
- OAuth、Browser Session、招待、途中権限失効を含む認証・認可lifecycle
- Control Serverおよび外部AI Providerへ送る情報のPrivacy境界
- Local Runnerが通信断中にも処理を継続する場合のローカル停止保証
- 公開ベータの容量、Backup目標、Release Cutlineと工程依存順

したがって、現時点の実装準備度は**条件付きで開始可能**と評価する。

Monorepo、Build／Test基盤、画面Prototype、Generic AnalyzerやConflict判定の純粋関数、Adapter interface、障害注入基盤などの可逆的な作業は開始できる。一方、本番用Aggregate Schema、認証・認可境界、復旧fence、Git外部副作用からDONEまでの状態機械は、関連する不変条件を明示的に決定した後で固定するのが安全である。

## 2. 現行Draft 0.3の解消・残存状況

| 項目 | 状況 | 評価 |
| --- | --- | --- |
| 別Repositoryを`NO_CONFLICT`の十分条件とする矛盾 | 解消済み | Repositoryをまたぐ機能、API契約、Data Modelの競合・依存を判定する規則へ修正されている。[requirements-draft.md:763-777](./requirements-draft.md#L763-L777) |
| Integration ConfirmationとMap Change Approvalの混同 | 解消済み | 前者はRemote統合確認、後者は統合後のMap更新例外として分離されている。[requirements-draft.md:540-573](./requirements-draft.md#L540-L573) [requirements-draft.md:1080-1100](./requirements-draft.md#L1080-L1100) |
| ApprovalとHuman Gateの混同 | 解消済み | 初回・再承認はApproval、Task作成後の判断待ちはHuman Gateとされている。[requirements-draft.md:374-390](./requirements-draft.md#L374-L390) [requirements-draft.md:938-943](./requirements-draft.md#L938-L943) |
| Runner Credentialのlifecycle | 通常時は解消、復元時は未解消 | 一回限りのPairing、Binding、期限、更新、失効、接続中停止は追加されたが、古いBackupへの復元で失効が巻き戻る問題は残る。[requirements-draft.md:589-597](./requirements-draft.md#L589-L597) |
| Project Scope | 部分解消 | Session／Runner identityと参加状況からScopeを導出する方針は明確だが、双方のProjectに参加する主体によるcross-project参照混入を直接拒否する不変条件が不足する。[requirements-draft.md:230-240](./requirements-draft.md#L230-L240) |
| Cancelと恒久Runner喪失 | 部分解消 | Execution無効化、中央占有解放、Remote確認、Worktree保持は追加された。Offline中のローカルprocess、後発Merge、統合後異常の終端が残る。[requirements-draft.md:974-1010](./requirements-draft.md#L974-L1010) |
| 検証からDONEまでの同一性 | 部分解消 | 一致を求める不変条件は追加されたが、検証時内容を機械比較可能な形で固定する規則がない。[requirements-draft.md:496-526](./requirements-draft.md#L496-L526) |
| 再起動・Backup復元後のReconciliation | 部分解消 | 操作ID、実状態確認、復元後のdispatch停止は追加されたが、復元世代または一律失効規則、RPO／RTOがない。[requirements-draft.md:1277-1283](./requirements-draft.md#L1277-L1283) [requirements-draft.md:1452-1459](./requirements-draft.md#L1452-L1459) |
| Local Runnerの実行境界 | 部分解消 | 信頼済みRepository、Worktree、環境変数制限は追加された。通信断時のwatchdogと外部通信の安全な既定値が残る。[requirements-draft.md:655-671](./requirements-draft.md#L655-L671) |
| Feature FreezeとRelease Readinessの名称・目的 | 解消済み | 二つのGateは分離されている。[requirements-draft.md:1491](./requirements-draft.md#L1491) |
| 公開ベータの日程と依存順 | 未解消、一部不整合 | 19.2全体をP0としながら、VPS、Backup、Restore、Rollbackの初回構築・検証がFeature Freeze後に置かれている。[requirements-draft.md:1535-1547](./requirements-draft.md#L1535-L1547) |
| Stable ID、AC、Traceability | 部分解消 | A-01からA-16、AC-01からAC-15は追加されたが、本文の規範要件とTest／Evidenceの対応は未整備である。[requirements-draft.md:1595-1820](./requirements-draft.md#L1595-L1820) |

## 3. Analyzer Coverage方針の評価

現行の次の方針は妥当であり、維持すべきである。

- 固定の解析カバレッジ率を設けない
- 解析範囲が狭いことだけを理由にExploreを必須にしない
- 競合判定を左右する**具体的な未確認事項**が残る場合だけExploreまたはConflict Reviewへ送る
- Repositoryが異なることを`NO_CONFLICT`の十分条件にしない

参照：

- [requirements-draft.md:822-834](./requirements-draft.md#L822-L834)
- [requirements-draft.md:1193-1205](./requirements-draft.md#L1193-L1205)
- [requirements-draft.md:1753-1777](./requirements-draft.md#L1753-L1777)

Analyzer Coverage不足自体を絶対ゲートにすると、File単位のEvidenceやTask Contractから独立性を十分判断できる場合まで停止させる。未確認の**具体的な関係**を判断基準にする現行方針の方が適切である。

追加すべきなのは、Conflict Decisionへ解析範囲、使用Evidence、具体的な未確認事項、入力revision、判定根拠を保存することであり、「Coverageが低いから自動的に`NO_CONFLICT`を禁止する」という変更ではない。

## 4. 高優先度の指摘

### H-01 Explore Taskの成功終端と工程境界が閉じていない

- **区分**：新規
- **判定**：confirmed
- **根拠**：Explore Taskは独立してQueue登録される一方、基本フローでは同一Task内の`EXPLORING`から`IMPLEMENTING`へ進むようにも読める。さらに共通DONE条件は検証、Remote統合、Baseline Map更新を要求し、読み取り専用Explore Taskの正常終了条件がない。[requirements-draft.md:273-279](./requirements-draft.md#L273-L279) [requirements-draft.md:301-325](./requirements-draft.md#L301-L325) [requirements-draft.md:397-424](./requirements-draft.md#L397-L424) [requirements-draft.md:469-480](./requirements-draft.md#L469-L480)
- **失敗シナリオ**：Explore Workerが原因、Evidence、書き込み候補を提出してもCommitやRemote統合がないためExplore TaskをDONEにできず、後続Implementation Taskを作成した後も滞留する。同一Task内Phaseと解釈すると、別Taskを作るRequest状態図とClaim／完了責任が食い違う。
- **改善案**：次のいずれかを明示的に決定する。
  1. 独立Task方式：Task type別Lifecycleを定義し、Evidence受理、未確認事項整理、Planned Impact確定、後続Task生成をExplore Taskの成功終端とする。
  2. 同一Task内Phase方式：Explore Taskの独立Queue登録をやめ、同じTask内で`EXPLORING`から`IMPLEMENTING`へ遷移する。  
  本レビューでは一方を自動採用しない。

### H-02 Backup復元をまたぐ旧Execution、Session、Credential、Commandの失効規則がない

- **区分**：部分解消の残存
- **判定**：confirmed
- **根拠**：旧Executionの更新拒否、通常時のCredential失効、復元後のdispatch停止と照合は追加されたが、Backup復元開始時に全active Execution、Lease、Runner Session、Browser Session、Credential、未ACK操作を失効させる規則も、復元前後を区別する単調な世代もない。[requirements-draft.md:271-281](./requirements-draft.md#L271-L281) [requirements-draft.md:589-597](./requirements-draft.md#L589-L597) [requirements-draft.md:625-653](./requirements-draft.md#L625-L653) [requirements-draft.md:1277-1283](./requirements-draft.md#L1277-L1283) [requirements-draft.md:1452-1459](./requirements-draft.md#L1452-L1459)
- **失敗シナリオ**：TaskをCancelしRunner Credentialを失効した後、それ以前のBackupへ復元する。復元DBでは旧ExecutionとCredentialが再び有効に見え、Runnerに残った既知の操作IDを持つ遅延ResultやArtifactを、復元後も受け入れ可能な再送と区別できない。
- **改善案**：次のいずれか、または同等方式を明示決定する。
  1. 復元時に全Execution、Lease、Session、Credential、未ACK操作を一律失効し、再認証または再Pairingと新Executionを必須にする。
  2. Backupとは独立して単調増加する復元世代または同等のfenceをCommand、Result、Event、Artifact、Git報告へ結び付け、旧世代を拒否する。  
  あわせてLease TTL、Heartbeat間隔、miss回数、OFFLINE遷移、照合timeout後の状態を検証可能な値として定義する。

### H-03 Approvalが不可変なTask Contract Versionへ束縛されていない

- **区分**：新規
- **判定**：confirmed
- **根拠**：Task Contract Versionと初回・再Approvalは言及されているが、Versionの不可変性、Approvalが参照するversion／revision／content identity、staleな承認の拒否規則がない。Approvalの必須情報も「対象Task Contract、Requester、判断、日時」に留まる。[requirements-draft.md:341-390](./requirements-draft.md#L341-L390) [requirements-draft.md:1447-1449](./requirements-draft.md#L1447-L1449)
- **失敗シナリオ**：RequesterがDraft V1を開いた後、遅延したSupervisor結果でV2へ更新される。Requesterが古い画面で承認すると、V1だけを承認する実装と、最新V2を承認済みにする実装の双方が成立し、Requesterが見ていない許可範囲からTaskが作成され得る。
- **改善案**：Task Contract Versionを不可変な対象として定義し、ApprovalをProject、Request、Version ID、revisionまたはcontent digest、Requester、判断、日時へ結び付ける。表示したVersionが最新でなければ承認を拒否して差分を再表示する。Approval作成、`APPROVED`遷移、公開範囲変更、Task Plan開始の整合境界も定義する。

### H-04 検証した内容をCommit、Remote、Map、DONEへ結び付ける内容識別子がない

- **区分**：部分解消の残存
- **判定**：confirmed
- **根拠**：一致確認と検証後変更時の再検証は明記されたが、EvidenceやIntegration Evidenceの最小Schemaには、検証対象のGit treeまたは同等の機械比較可能な内容識別子がない。[requirements-draft.md:496-526](./requirements-draft.md#L496-L526) [requirements-draft.md:540-569](./requirements-draft.md#L540-L569) [requirements-draft.md:1084-1094](./requirements-draft.md#L1084-L1094) [requirements-draft.md:1178-1191](./requirements-draft.md#L1178-L1191) [requirements-draft.md:1441-1449](./requirements-draft.md#L1441-L1449)
- **失敗シナリオ**：Verifierが内容T1を合格にした後、生成物、untracked file、file modeなどが変化したT2をCommitする。再起動後にはT1を機械比較する情報が残らず、Squash後のRemote内容やMap Change SetがT1と同一だったかを検証できない。
- **改善案**：Record名やDB方式は固定せず、検証時にRepository、Task、Executionまたはfence、Task Contract Version、base commit、検証対象の内容識別子、dirty／untrackedの扱い、Validation集合、Verified Impact revisionを不可変に結び付ける。Commit前、Push前、統合確認時、Map更新時に同じ対象を参照し、内容が変わればEvidenceを失効させて再検証する。Squash／Cherry-pickの内容同値規則もACへ追加する。

### H-05 Remote統合済みだがDONE不能なTaskの回復経路がない

- **区分**：部分解消の残存
- **判定**：confirmed
- **根拠**：Remote統合済みでも、未検証、検証不合格、または検証内容と不一致ならDONEにできない。一方、統合確認後はCancelを拒否し、Revert用Requestは元TaskをDONEにした後に作成するとされる。[requirements-draft.md:540-577](./requirements-draft.md#L540-L577) [requirements-draft.md:974-1006](./requirements-draft.md#L974-L1006) [requirements-draft.md:1739-1751](./requirements-draft.md#L1739-L1751)
- **失敗シナリオ**：未検証Commitを含むPRが人手でMergeされる。元TaskはDONE条件を満たさず、統合済みなのでCancelもできず、Revert用Requestも作成できない。
- **改善案**：利用者向け状態を増やすかどうかとは別に、`RECOVERY_REQUIRED`相当の内部状態またはBlockerを定義する。Remote内容の再検証、Reconcile、Revert Request作成へ進む経路、操作者、Evidence、Reservation解放条件、依存Task通知を定める。元TaskをDONEと偽装することは回復策にしない。

### H-06 Cancel後にopen PRがMergeされる競合窓が残る

- **区分**：新規
- **判定**：confirmed
- **根拠**：Cancel処理はRemoteを一度確認し、未統合ならChange Reservationを解放するが、open PRを閉じる、Merge不能にする、終端までReservationを維持する、後発Mergeを継続検出する規則がない。[requirements-draft.md:506-530](./requirements-draft.md#L506-L530) [requirements-draft.md:548-560](./requirements-draft.md#L548-L560) [requirements-draft.md:974-1004](./requirements-draft.md#L974-L1004)
- **失敗シナリオ**：Cancel時には未統合だったDraft PRが、その後Readyへ変更されてMergeされる。既に同じ変更範囲を取得した後続TaskとRemote上で衝突するが、元TaskはCANCELEDでMap更新や復旧処理がない。
- **改善案**：Push済みBranchまたはopen PRがある場合、単発の未統合確認だけでReservationを解放しない。GitHub側でPR closeまたはMerge不能を確認するか、担当者によるcloseとRemote再取得のEvidenceを要求する。Cancel記録へPR番号、head SHA、確認状態を保存し、後発Mergeを検出した場合は回復経路へ送る。

### H-07 Human Gate承認者が退出すると、統合後Taskを終端できない

- **区分**：部分解消の残存
- **判定**：confirmed
- **根拠**：Map Change Approvalの初期承認者はTask Assigneeであり、MVPではProject Adminによる担当者変更を提供しない。承認者退出時はAdminがCancelできるとされる一方、Remote統合確認後はCancelを拒否する。[requirements-draft.md:238-240](./requirements-draft.md#L238-L240) [requirements-draft.md:562-577](./requirements-draft.md#L562-L577) [requirements-draft.md:938-964](./requirements-draft.md#L938-L964) [requirements-draft.md:974-1008](./requirements-draft.md#L974-L1008) [requirements-draft.md:1088-1100](./requirements-draft.md#L1088-L1100)
- **失敗シナリオ**：Remote統合後にMap Change Approvalが作られ、その直後にTask AssigneeがProjectから外れる。元Assigneeは判断も再エスカレーションもできず、Adminは担当変更もCancelもできない。
- **改善案**：承認者の退出、権限喪失、アカウント喪失を例外条件として、同じGateをProject Adminまたは明示した適格者へ監査付きで再割当てする。これは承認の強制スキップではなく、新しい承認者がRemote差分、検証記録、Verified Impact、既存Evidenceを再確認する経路とする。

### H-08 Task作成前のSupervisorを実行するRunnerが決まらない

- **区分**：新規
- **判定**：confirmed
- **根拠**：SupervisorはLocal RunnerでClarifying、Task Contract Draft、Explore要否判断を行うが、TaskとAssigneeが存在する前のRunner選択、委任、Runner不在時の状態がない。[requirements-draft.md:289-325](./requirements-draft.md#L289-L325) [requirements-draft.md:457-473](./requirements-draft.md#L457-L473) [requirements-draft.md:583-609](./requirements-draft.md#L583-L609) [requirements-draft.md:791-806](./requirements-draft.md#L791-L806)
- **失敗シナリオ**：Runner未登録のMemberがRequestを作成する。Control Server上ではSupervisorを実行せず、Task Assigneeもまだ存在しないため開始先がない。他ユーザーのRunnerへ暗黙に送ると、承認前Requestの非公開境界を破る可能性がある。
- **改善案**：Requester所有Runner、Project単位で委任済みのSupervisor Runner、Requesterが選択しRunner Ownerが受領する方式など、候補とPrivacy影響を提示して明示決定する。Runner不在、OFFLINE、PAUSED、許可拒否時のRequest状態、解除者、再開Event、AI利用量への同意も定義する。

### H-09 OAuth transactionとBrowser Sessionの安全契約が不足する

- **区分**：新規
- **判定**：confirmed
- **根拠**：GitHub OAuthによる本人確認、独自Session、Session Cookie、TLSは定義されているが、OAuth開始Browserとcallbackのbinding、code injection対策、Session rotation／失効、CSRF防止がない。[requirements-draft.md:142-150](./requirements-draft.md#L142-L150) [requirements-draft.md:1267-1274](./requirements-draft.md#L1267-L1274) [requirements-draft.md:1429-1439](./requirements-draft.md#L1429-L1439) [requirements-draft.md:1570-1574](./requirements-draft.md#L1570-L1574)
- **失敗シナリオ**：攻撃者が自分のOAuth callbackを被害者Browserで開かせ、被害者に攻撃者アカウントのSessionを発行させる。
- **改善案**：方式名だけでなく、OAuth transactionの短命・一回限りbinding、認可code再利用拒否、厳密なredirect URI、PKCEまたは同等のcode injection対策を要件化する。Session rotation、idle／absolute expiry、logout／権限変更時失効、Cookie属性、CSRF tokenまたはOrigin検証も定義する。

### H-10 招待の対象Identityとlifecycleが未定義である

- **区分**：新規
- **判定**：confirmed
- **根拠**：既存Projectへの参加を招待制とし、参加前のProject情報を秘匿する規則はあるが、招待対象Identity、付与Role、期限、一回性、取消し、再送時の旧招待失効、受諾時のSession Identity照合がない。[requirements-draft.md:142-150](./requirements-draft.md#L142-L150) [requirements-draft.md:1495-1500](./requirements-draft.md#L1495-L1500) [requirements-draft.md:1779-1783](./requirements-draft.md#L1779-L1783)
- **失敗シナリオ**：特定ユーザー向けの招待URLが漏れ、招待対象Identityを検査しない実装で別ユーザーが先に参加する。
- **改善案**：InviteにProject、対象Identityまたは明示的な汎用招待種別、Role、発行者、期限、一回性、取消し状態を持たせる。受諾時に現在Session Identity、未使用、未失効、未取消し、発行者の現在権限を検査する。

### H-11 cross-project参照混入を直接拒否する関係不変条件が不足する

- **区分**：部分解消の残存
- **判定**：plausible
- **根拠**：Projectをデータ分離単位とし、各RecordへProject IDを持たせる広い規則は存在する。しかし、参照元と参照先のProject一致を直接要求しておらず、双方のProjectに参加する主体を使った否定系ACもない。[requirements-draft.md:230-240](./requirements-draft.md#L230-L240) [requirements-draft.md:1178-1191](./requirements-draft.md#L1178-L1191) [requirements-draft.md:1315-1326](./requirements-draft.md#L1315-L1326) [requirements-draft.md:1781-1784](./requirements-draft.md#L1781-L1784)
- **失敗シナリオ**：Project AとBの双方に参加するユーザーが、AのTaskへBのArtifactやMap Nodeを関連付ける。各IDについてユーザーの参加状況だけを検査する実装では保存でき、A側へBのMetadataや内容が露出し得る。
- **改善案**：全Project-owned Record、非同期Job、Queue message、Artifact keyについて、親子、参照元、参照先のProjectが一致しなければ保存・処理できない不変条件を定義する。複合Foreign Key、RLS、transaction内検査などの具体方式は実装設計で選択できる。

### H-12 認可要素の途中失効時Action Matrixがない

- **区分**：新規
- **判定**：confirmed
- **根拠**：Project離脱時の停止規則はあるが、Capability削除、Role変更、Repository Binding取消し、Runner Ownerによる実行許可取消し、必要な実行制限の不成立が実行中に発生した場合の扱いがない。[requirements-draft.md:177-240](./requirements-draft.md#L177-L240) [requirements-draft.md:647-669](./requirements-draft.md#L647-L669) [requirements-draft.md:675-683](./requirements-draft.md#L675-L683) [requirements-draft.md:1431-1439](./requirements-draft.md#L1431-L1439)
- **失敗シナリオ**：Backend Taskの実行中にBackend CapabilityまたはRepository実行許可が取り消されても、既存processがCommit／Pushまで進む実装と、次のResultだけを拒否してprocessを動かし続ける実装の双方が成立する。
- **改善案**：認可要素ごとに途中変更時のAction Matrixを定義する。少なくとも新規CommandとGit外部書き込みを拒否し、ExecutionをfenceしてRunnerへ停止を指示する。Task状態、Claim／Reservationの維持・解放、復権後の再開条件も定める。

### H-13 最後のactive Project Adminを維持する不変条件と復旧主体がない

- **区分**：新規
- **判定**：confirmed
- **根拠**：Project作成者へのAdmin付与と複数Adminの許可はあるが、最低一人を維持する規則、最後のAdminの退出・降格・除外拒否、アカウント喪失時の復旧主体がない。[requirements-draft.md:153-175](./requirements-draft.md#L153-L175) [requirements-draft.md:230-240](./requirements-draft.md#L230-L240) [requirements-draft.md:808-820](./requirements-draft.md#L808-L820) [requirements-draft.md:1110-1138](./requirements-draft.md#L1110-L1138)
- **失敗シナリオ**：唯一のAdminが退出またはアカウントを喪失し、Role、Repository、Runner失効、競合優先順位、Baseline Mapを管理できる主体がいなくなる。
- **改善案**：active Project Adminを最低一人維持し、最後のAdminの退出、除外、降格を原子的に拒否する。アカウント喪失に備え、内容非開示、本人確認、監査、必要に応じた複数人承認を伴う運用者break-glass復旧を明示決定する。

### H-14 自動送信ArtifactへSecret検査が適用されない

- **区分**：新規
- **判定**：confirmed
- **根拠**：手動共有するCode Snippet、Diff抜粋、Log抜粋にはSecret検出があるが、自動送信するTask Summary、調査結果、Evidence、構造化Test結果、再現結果には同じ規則が明記されていない。[requirements-draft.md:1315-1326](./requirements-draft.md#L1315-L1326) [requirements-draft.md:1341-1359](./requirements-draft.md#L1341-L1359) [requirements-draft.md:1695-1707](./requirements-draft.md#L1695-L1707)
- **失敗シナリオ**：Test結果のexpected／actualやAI生成SummaryにAuthorization header、DB接続文字列、署名付きURLが含まれ、自動ArtifactとしてControl ServerとBackupへ送信される。
- **改善案**：Control Serverへ出るすべてのArtifact field、Evidence、Summary、Validation結果、Metadataへ共通のSecret検出・redaction policyを適用する。検査に失敗した場合は自動送信せずLocal quarantineとし、秘匿値を除いたpreviewを利用者へ表示する。

### H-15 外部AI Providerへの送信境界と同意主体が未定義である

- **区分**：新規
- **判定**：confirmed
- **根拠**：ソース全文、完全Diff、Raw LogをControl Serverへ自動送信しない境界は詳しいが、AI CLIが外部Providerへ送るコード断片、Task Contract、Log、Provider account、保持・学習利用条件、同意主体は定められていない。「Local Runnerへ保持」と「外部Providerへ送信しない」は同義ではない。[requirements-draft.md:1048-1050](./requirements-draft.md#L1048-L1050) [requirements-draft.md:1303-1311](./requirements-draft.md#L1303-L1311) [requirements-draft.md:1328-1355](./requirements-draft.md#L1328-L1355) [requirements-draft.md:1471-1476](./requirements-draft.md#L1471-L1476)
- **失敗シナリオ**：Private Repositoryのコード断片や障害Logが、Projectで許可していない個人AI Provider accountへ送られる。
- **改善案**：Adapterごとに、送信可能なデータ、禁止データ、Secret／個人情報検査、Provider account／organization、保持・学習条件、送信Metadata、事前表示、同意主体を定義する。具体的なProviderや契約条件は本レビューで確定せず、公開前の明示決定事項にする。

### H-16 Offline RunnerではCancel後もローカルprocessが継続し得る

- **区分**：部分解消の残存
- **判定**：confirmed
- **根拠**：中央側ではExecutionを無効化して占有を解放できるが、通信断中のRunnerがControl Session喪失やLease失効を自律検知してprocess treeを止める規則がない。[requirements-draft.md:100-103](./requirements-draft.md#L100-L103) [requirements-draft.md:625-635](./requirements-draft.md#L625-L635) [requirements-draft.md:647-669](./requirements-draft.md#L647-L669) [requirements-draft.md:974-1006](./requirements-draft.md#L974-L1006) [requirements-draft.md:1665-1675](./requirements-draft.md#L1665-L1675)
- **失敗シナリオ**：Control Serverとの通信だけが切れ、Mac、AI CLI、Test、外部通信は動作している。AdminがCancelして中央TaskをCANCELEDにしても、RunnerがCancelを受信できず旧processが継続する。
- **改善案**：Control Session喪失またはExecution Lease失効を検出するローカルwatchdog、process group停止、手動停止コマンド、停止Journalを定義する。停止保証まで`CANCELING`を維持するか、中央終端と`LOCAL_CLEANUP_PENDING`相当を区別するかを明示決定し、未停止の可能性と手順を表示する。

### H-17 BackupのRPO、RTO、DB／Artifact整合点が定義されていない

- **区分**：部分解消の残存
- **判定**：confirmed
- **根拠**：VPS外Backupと復旧試験は要求されているが、取得頻度、最大許容損失、復旧時間、DBとArtifactの共通整合点、保持世代、破損検査がない。[requirements-draft.md:1407-1409](./requirements-draft.md#L1407-L1409) [requirements-draft.md:1452-1459](./requirements-draft.md#L1452-L1459) [requirements-draft.md:1568-1577](./requirements-draft.md#L1568-L1577) [requirements-draft.md:1791](./requirements-draft.md#L1791)
- **失敗シナリオ**：DBとArtifactを異なる時刻でBackupし、復元DBが存在しないArtifactを参照する。23時間分のApproval、Audit、Map更新を失っても、サービスを起動できれば復旧成功と主張できる。
- **改善案**：公開ベータ用のRPO、RTO、取得頻度、保持世代、DB／Artifactの整合Snapshot識別子、checksum、参照整合性検査、restore drill頻度を明示決定する。指定RPO内のBackupから指定RTO内に復旧し、Artifact参照、Audit、Map、旧Session／Execution拒否を検証するACを追加する。

### H-18 P0の主要統合経路にバッファとRelease Cutlineがない

- **区分**：部分解消の残存
- **判定**：confirmed
- **根拠**：19.2全体をP0とし、9月24日までに実装済みとする一方、主要経路はRunner、Supervisor／Finalizer、Map／Conflict、Remote統合、復旧の順に強く依存する。週末判定後の処理は未完了P0を次期間へ送るだけで、日付付きの縮退・延期判断点がない。[requirements-draft.md:1491](./requirements-draft.md#L1491) [requirements-draft.md:1495-1518](./requirements-draft.md#L1495-L1518) [requirements-draft.md:1535-1557](./requirements-draft.md#L1535-L1557) [requirements-draft.md:1561-1593](./requirements-draft.md#L1561-L1593)
- **失敗シナリオ**：Runner E2Eが遅れると、後続のSupervisor、Map、Conflict、Human Gate、Remote統合の結合試験が連鎖的に遅れるが、9月24日直前まで公開形態変更か延期かを判断する基準がない。
- **改善案**：日付付きRelease Cutlineと、各判定点で提示する選択肢を定義する。公開延期、招待制Demo Beta、Task Group停止、Map可視化専用、Remote merge手動化などは、影響と変更後の受け入れ条件を示した要件変更案として扱い、自動適用しない。

### H-19 本番相当VPS、Backup、Restore、Rollbackの初回構築がFeature Freeze後に置かれている

- **区分**：工程上の不整合
- **判定**：confirmed
- **根拠**：VPS、Domain、TLS、Backupは19.2のP0であり、Feature Freeze条件は19.2を実装済みとする。一方、工程表ではVPS、Backup、復旧、Rollbackの構築・検証を9月25日以降に配置している。[requirements-draft.md:1491](./requirements-draft.md#L1491) [requirements-draft.md:1517](./requirements-draft.md#L1517) [requirements-draft.md:1544-1546](./requirements-draft.md#L1544-L1546) [requirements-draft.md:1561-1581](./requirements-draft.md#L1561-L1581)
- **失敗シナリオ**：9月25日の初回RestoreでRunner protocolやDB列の変更が必要と判明し、Feature Freeze後にMigrationとRollback手順を変更して、残り二日で再Restore、Security試験、複数ユーザー試験、Demo三回をやり直すことになる。
- **改善案**：次のいずれかを明示決定する。
  1. 本番相当VPS、TLS、Backup、Restore、Rollbackの初回構築をFeature Freeze前へ移し、Gate後は最終Evidence取得だけにする。
  2. Feature Freezeの対象または日付を、P0およびRelease Readinessへの影響を示した要件変更として改定する。  
  本レビューでは工程変更や延期を自動確定しない。

## 5. 中優先度の指摘

### M-01 21.2／21.3の規範状態が文書冒頭の既定規則と衝突する

- **判定**：confirmed
- **根拠**：未注記項目を確定扱いにする一方、21.2と21.3には状態列がない。また「21.1で暫定とした項目」への参照があるが、21.1は全件「確定」と記載されている。[requirements-draft.md:18-28](./requirements-draft.md#L18-L28) [requirements-draft.md:1793-1851](./requirements-draft.md#L1793-L1851)
- **改善案**：21.2と21.3へ状態列を追加し、決定項目と安全側代替動作の状態を分けて示す。28行目の参照先と、本文と一覧が不一致の場合の優先順位を修正する。文書内の「確定」を実際の承認とみなすための条件も別途定義する。

### M-02 Task受領のCapability／Runner predicateが一つに閉じていない

- **判定**：confirmed
- **根拠**：
  - 複数Work Areaを持つ単一Taskに、一体変更Capabilityが必要か不明である。
  - Capability不足Gateの初期承認者と許容結果がない。
  - 一人が複数Runnerを持つ場合、同一Runner上でRepository Binding、AVAILABLE、実行制限、空き枠、必要Adapterを満たすことが要求されていない。  
  [requirements-draft.md:177-228](./requirements-draft.md#L177-L228) [requirements-draft.md:583-669](./requirements-draft.md#L583-L669) [requirements-draft.md:675-712](./requirements-draft.md#L675-L712) [requirements-draft.md:894-972](./requirements-draft.md#L894-L972)
- **改善案**：「複数Work Areaを必要とする実行単位」へTask／Task Group共通predicateを定義する。受領時にeligible Runnerを一台選び、Claim、Execution、LeaseをそのRunner IDへBindingする。Capability不足Gateは、Capability変更後の再判定、安全分割、Contract再承認、Cancelなどの結果に限定し、Gate承認だけでpredicateを迂回させない。

### M-03 Task Group受領の並行時不変条件が不足する

- **判定**：plausible
- **根拠**：Task Group受領者が全子Taskを担当する結果は明記されているが、Groupと子Taskの同時受領、依存待ち子Taskの予約時点、部分失敗、部分Cancel、Group解放の規則がない。[requirements-draft.md:673-695](./requirements-draft.md#L673-L695) [requirements-draft.md:1615-1619](./requirements-draft.md#L1615-L1619)
- **改善案**：専用Record名は固定せず、Group受領と全子Taskの受領競争に最大一人だけが勝つ原子的な不変条件を定義する。Leaseと実行用Change Reservationは、各子Taskが実行可能になった時点で取得するかどうかも明示する。

### M-04 Conflict Decisionの入力revisionと異なる競合Taskの同時受領ACがない

- **判定**：plausible
- **根拠**：重なるChange Reservationを同時取得させない不変条件は存在するが、AC-03は同じTaskの二重受領だけを扱う。また「同じ入力」を後日再構成するためのTask Contract、Task Impact、Map、Queue、Claim、Reservationの入力revisionがない。[requirements-draft.md:824-834](./requirements-draft.md#L824-L834) [requirements-draft.md:1140-1160](./requirements-draft.md#L1140-L1160) [requirements-draft.md:1443-1450](./requirements-draft.md#L1443-L1450) [requirements-draft.md:1615-1619](./requirements-draft.md#L1615-L1619)
- **改善案**：異なる二Taskが同一Write Scopeを同時受領した場合に成功は最大一方とするACを追加する。Conflict Decisionには入力revisionまたは同等のSnapshot識別子を保存する。

### M-05 Request取下げ、Requester退出、緊急停止のlifecycleが不足する

- **判定**：Request取下げと孤立Requestはconfirmed、Claim後Requesterの停止経路はplausible
- **根拠**：Request状態図に取下げ終端がなく、承認前RequestはRequester以外に存在も表示しない一方、Requester退出時にAdminがRequest Cancelを選べるとされる。Claim後はRequester自身に停止・改訂開始の一般経路がない。[requirements-draft.md:301-339](./requirements-draft.md#L301-L339) [requirements-draft.md:808-820](./requirements-draft.md#L808-L820) [requirements-draft.md:974-1010](./requirements-draft.md#L974-L1010)
- **改善案**：Requestに`WITHDRAWN`、`CANCELED`、`ORPHANED`相当の状態または専用Blockerを定義し、遅延Supervisor結果、Approval、公開範囲、保持、Auditを閉じる。Adminへ内容を開示せず孤立Requestの識別情報とCancelだけを表示する案、自動取下げ案などを明示決定する。Claim後Requesterの停止申請を提供するかどうかも責任分界として決定する。

### M-06 Finalizer設定がOFFの場合の正規完了経路がない

- **判定**：confirmed
- **根拠**：ON時の自動Commit／Push／PR作成は定義されているが、OFFが自動起動だけを止めるのか、操作自体を禁止するのか、外部の手動Git操作を正規経路にするのかがない。[requirements-draft.md:506-530](./requirements-draft.md#L506-L530) [requirements-draft.md:540-577](./requirements-draft.md#L540-L577) [requirements-draft.md:1727-1747](./requirements-draft.md#L1727-L1747) [requirements-draft.md:1830](./requirements-draft.md#L1830)
- **改善案**：各設定について「自動起動のみ無効」か「操作自体を禁止」かを明記する。手動Finalizerを正規経路にする場合は、Actor、Runner command、検証内容との一致、操作ID、Audit、再送規則を自動時と共通化する。外部Git操作を認める場合は、検出、内容照合、再検証、Evidence提出権限を定義する。

### M-07 操作IDとRunner発Eventの耐久性が規範化されていない

- **判定**：plausible
- **根拠**：同一操作IDの重複排除は明確だが、初回dispatch前のID耐久化、再起動後の同一ID再利用、Runner発Event／Artifactの安定した適用キーと逆順拒否がない。[requirements-draft.md:647-653](./requirements-draft.md#L647-L653) [requirements-draft.md:1267-1283](./requirements-draft.md#L1267-L1283) [requirements-draft.md:1441-1449](./requirements-draft.md#L1441-L1449) [requirements-draft.md:1786-1789](./requirements-draft.md#L1786-L1789)
- **改善案**：論理操作IDを初回dispatch前に永続化または決定論的に導出し、再起動後も同じ論理操作には同じIDを使う。Result、Event、ArtifactへExecution／fenceと安定したidempotency keyを持たせ、適用済みと逆順拒否を定義する。Outbox等の方式は実装候補であり、要件では固定しない。

### M-08 Verifier／Evaluator異常終了時の結果とRetry後遷移がない

- **判定**：confirmed
- **根拠**：不合格時のSupervisor戻しとRetry上限はあるが、timeout、OOM、signal、Schema不正、必須Validation未実行、Runner切断をどの結果と状態へ分類するかがない。[requirements-draft.md:420-455](./requirements-draft.md#L420-L455) [requirements-draft.md:496-504](./requirements-draft.md#L496-L504) [requirements-draft.md:898-920](./requirements-draft.md#L898-L920) [requirements-draft.md:1603-1613](./requirements-draft.md#L1603-L1613)
- **改善案**：Validation Resultを`PASS`、`FAIL`、`ERROR`、`INCONCLUSIVE`、`CANCELED`、`NOT_RUN`等へ分ける。対象内容、attempt、exit情報、timeout、完全性を保存し、`ERROR`、`INCONCLUSIVE`、`NOT_RUN`をPASSへ昇格させない。Retry上限後のTask状態、占有解放、再実行権限を定義する。

### M-09 条件付き承認の条件を保持・検査するモデルがない

- **判定**：confirmed
- **根拠**：Human Gateの結果に「条件付き承認」があるが、条件のSchema、検証主体、Evidence、Gateを解決する時点、未達時処理がない。[requirements-draft.md:909-936](./requirements-draft.md#L909-L936) [requirements-draft.md:938-972](./requirements-draft.md#L938-L972)
- **改善案**：MVPから条件付き承認を外すか、条件を構造化したObligation／Blockerとして定義するかを明示決定する。後者では、検証主体、Evidence、機械判定可否、未達時処理、全条件充足後のGate解決を定め、自由記述条件だけで自動再開しない。

### M-10 本文の規範要件とAC／Test／EvidenceのTraceabilityがない

- **判定**：confirmed
- **根拠**：A決定IDとAC IDは追加されたが、本文の個別規範文には安定ID、状態、承認記録、対応AC／Test／Evidenceがない。[requirements-draft.md:12-28](./requirements-draft.md#L12-L28) [requirements-draft.md:1595-1820](./requirements-draft.md#L1595-L1820) [requirements-draft.md:1847-1849](./requirements-draft.md#L1847-L1849)
- **改善案**：規範要件へFR、SEC、INT、REC、OPS、PERF等の安定IDを付け、状態、文書版、明示的な決定記録、変更履歴を保持する。`REQ → 決定 → AC → Test Case → 実行結果 → Evidence`の対応表をRelease Readiness入力にする。

### M-11 Audit Eventの共通Schema、必須Event、Metrics、Alertが不足する

- **判定**：confirmed
- **根拠**：監査対象は広く列挙されているが、共通相関Schema、OAuth／Session／Invite／Membership／重要Artifact閲覧、認可拒否、Queue ageやstale拒否の監視がない。[requirements-draft.md:1271-1283](./requirements-draft.md#L1271-L1283) [requirements-draft.md:1361-1373](./requirements-draft.md#L1361-L1373) [requirements-draft.md:1568-1577](./requirements-draft.md#L1568-L1577)
- **改善案**：共通Audit Eventへevent ID、Project、actor、subject、Task、Execution、Runner Session、Operation、correlation／causation、input revision、before／after、outcome、error code、時刻を定義する。認証、Session、Invite、Membership、Repository Binding、重要Artifact read／export、認可拒否を必須Eventへ追加する。Queue age、Heartbeat age、Retry、stale拒否、reconciliation時間などのMetricsとAlert条件も定義する。

### M-12 公開ベータの容量Envelopeと負荷合格条件がない

- **判定**：confirmed
- **根拠**：複数ProjectとRunnerを単一VPSで扱うが、同時利用者、Runner接続、Task、Map、Artifact、API latency、Memory、Diskの目標がない。2GBは候補であり、不足が確定したわけではないが、採否を判断する基準がない。[requirements-draft.md:1379-1409](./requirements-draft.md#L1379-L1409) [requirements-draft.md:1427-1476](./requirements-draft.md#L1427-L1476) [requirements-draft.md:1482-1518](./requirements-draft.md#L1482-L1518) [requirements-draft.md:1568-1577](./requirements-draft.md#L1568-L1577)
- **改善案**：公開ベータの同時User／Project／Runner／active Task、Map Node／Edge、Artifact件数とbyte、Heartbeat頻度、API concurrency、DB connection、Queue長を決定する。そのEnvelopeでp95 latency、Heartbeat遅延、error rate、CPU／Memory／Disk、soak、強制再起動後の整合性を測る。2GB、4GB、Quota変更のいずれを採るかは測定結果に基づき明示決定する。

### M-13 データ保持・削除の対象がArtifact以外とBackupまで閉じていない

- **判定**：plausible
- **根拠**：B-04はArtifactの保持・削除を扱うが、Request会話、Evidence、Membership、Runner Metadata、Audit、Local Raw Log、Backupの保持と削除伝播を対象にしていない。[requirements-draft.md:1315-1359](./requirements-draft.md#L1315-L1359) [requirements-draft.md:1407-1409](./requirements-draft.md#L1407-L1409) [requirements-draft.md:1829](./requirements-draft.md#L1829)
- **改善案**：B-04をデータ種別別lifecycleへ拡張し、保持期間、削除権限、Project／Account終了時処理、Auditの例外保持、Local cleanup、Backup expiry、復元後の削除再適用を決定する。tombstoneやcrypto-erasureなどの方式名は固定不要だが、削除前Backupから復元しても公開再開前に不可視化される結果をACへ加える。

### M-14 Repository由来Commandの外部通信に安全な既定値がない

- **判定**：plausible
- **根拠**：外部接続をRunner Ownerが設定する規則はあるが、初期値、許可対象、AI Provider通信との分離、localhost／LAN／metadata endpointの扱いがない。[requirements-draft.md:655-671](./requirements-draft.md#L655-L671) [requirements-draft.md:1435-1438](./requirements-draft.md#L1435-L1438) [requirements-draft.md:1784-1790](./requirements-draft.md#L1784-L1790)
- **改善案**：Repository由来Commandの外部通信を既定で無効にするかどうかを明示決定し、許可する場合はRepositoryまたはTask単位の宛先・用途allowlistを定義する。AI CLI本体のProvider通信と、そのAIが起動するshell／Test Commandの通信を別policyにし、localhost、LAN、link-local、metadata endpointは明示許可時だけ利用可能とする。

## 6. 低優先度の指摘

### L-01 Release Readiness Gateの再現条件と例外記録が不足する

- **判定**：plausible
- **根拠**：Release Readinessには具体的な条件が多数あるため、Gate全体が未定義という評価は当たらない。一方、「重大障害」「同じ環境」「Demo停止」の境界、同一Build、初期状態の再生成、途中失敗時の連続成功回数reset、`NOT_RUN`／`INCONCLUSIVE`の扱い、Scope変更時の例外記録がない。[requirements-draft.md:1491](./requirements-draft.md#L1491) [requirements-draft.md:1537-1557](./requirements-draft.md#L1537-L1557) [requirements-draft.md:1561-1581](./requirements-draft.md#L1561-L1581) [requirements-draft.md:1603-1613](./requirements-draft.md#L1603-L1613)
- **改善案**：Release Blockerを影響、頻度、回復可否で定義する。Demo三回は同一Build、明示した環境・Test Data、毎回再生成した初期状態で実行し、途中失敗で連続回数をresetする。必須Testの`NOT_RUN`と`INCONCLUSIVE`は不合格とする。明示的なScope変更には承認者、期限、根拠、影響、再試験条件を記録する。

## 7. 棄却した候補

次の候補は、今回の検証では欠陥として扱わない。

### R-01 Cancel時にLeaseを停止ACK前に解放すると、直ちに同一Runnerで二重processになる

- **判定**：rejected
- **理由**：1台のRunnerにつき重いExecutionは1件であり、接続中Cancelではprocess終了後にRunnerを再びAVAILABLEにできる。Offline Runnerも旧process終了とWorktreeの破棄対象化まで新しいTaskを受領できない。[requirements-draft.md:621-623](./requirements-draft.md#L621-L623) [requirements-draft.md:1002-1004](./requirements-draft.md#L1002-L1004)
- **補足**：Offline中の旧process継続は別の問題であり、H-16として残る。

### R-02 Project Adminによる自動Git設定がRunner Ownerの権限を上書きする

- **判定**：rejected
- **理由**：現行要件はProject AdminにProject設定、Runner OwnerにRepository単位のローカル実行許可を割り当て、両者を組み合わせた責任分界としている。[requirements-draft.md:153-175](./requirements-draft.md#L153-L175) [requirements-draft.md:506-530](./requirements-draft.md#L506-L530) [requirements-draft.md:655-669](./requirements-draft.md#L655-L669)
- **補足**：操作別にRunner Ownerの再同意を求める方針は採用可能だが、現行要件とは異なる新しい要件決定として扱う。

### R-03 Semantic Map／ConflictはTypeScript Demoでしか安全に検証されない

- **判定**：rejected
- **理由**：Generic Analyzer、未確認事項の明示、Explore、Conflict Review、Human Gateへの安全側経路が既に定義されている。TypeScript／Next.js／PrismaはEnd-to-End fixtureであり、全言語で同じ深さの自動Semantic解析を保証する要件ではない。[requirements-draft.md:1193-1215](./requirements-draft.md#L1193-L1215) [requirements-draft.md:1677-1693](./requirements-draft.md#L1677-L1693) [requirements-draft.md:1753-1777](./requirements-draft.md#L1753-L1777)

## 8. 可逆的に開始可能な作業

次の作業は、未決定方式を固定せず、差し替え可能な境界を維持する限り開始できる。

- Monorepo、Build、Lint、Typecheck、Unit Test、Migration検証用の基盤
- 静的なDashboard、Task Detail、Approval／Human Gate画面のPrototype
- Demo Repositoryと再現可能なTest Data
- Generic Analyzerの純粋関数部分とFile単位Map出力のPrototype
- Conflict判定の純粋関数とDecision入力Snapshotの実験
- AI CLI Adapter interface、mock Adapter、recorded outputによるTest harness
- Runnerのprocess group停止、watchdog、Operation JournalのPrototype
- 障害注入Test harness
  - 通信切断
  - 重複・逆順Event
  - OOM、timeout、Schema不正
  - 検証後変更
  - Remote Head移動
  - Cancel後のPR Merge
  - Backup巻き戻し
  - stale Approval
  - 実行中のCapability／Repository許可失効
- 本番相当VPS、TLS、Backup、Restore、Rollbackを早期検証するIaCとStaging環境
- Stable IDとTraceability表の雛形

## 9. 明示決定前に固定しない領域

次は後付け変更の影響が大きいため、関連する改善案を明示決定するまで、本番Schemaや外部契約を固定しないことを推奨する。

- Request、Explore Task、Implementation Task、Task GroupのAggregate別Lifecycle
- Approval、Task Contract Version、Human Gate、条件付き承認のSchema
- Execution、Lease、Runner Session、Operation、復元世代のfencingモデル
- Claim、Change Reservation、Task Group予約の原子性境界
- 検証内容、Git操作、Integration Evidence、Map変更、DONEを結ぶ内容同一性
- OAuth transaction、Browser Session、Invite identity
- Project Scopeの参照制約と途中権限失効Action Matrix
- 最後のProject Admin喪失時の復旧方式
- Runner Credentialの復元時失効方式
- Artifact、Evidence、AI Provider送信、保持・削除のPrivacy境界
- Remote統合後のReconcile／Revert／Gate再割当て状態機械
- 公開ベータの容量、RPO、RTO、Release Cutline
- P0縮小、提供形態変更、公開延期のいずれかを前提にした設計

## 10. 推奨する修正順序

1. 21章の状態表記を修正し、「確定」「暫定」「未決定」と実際の承認記録を区別する。
2. Request、Explore Task、Implementation Task、Task Group、Cancel／WithdrawのAggregate別状態遷移を定義する。
3. Task Contract VersionとApprovalの不可変なbindingを確定する。
4. Lease／Heartbeat、操作ID、通常再起動、Backup復元をまたぐfencingと失効規則を確定する。
5. 検証対象からCommit、Remote、Map、DONEまでの機械比較可能な内容同一性を定義する。
6. Remote統合後異常、Cancel後の後発Merge、承認者退出、Finalizer OFFの回復経路を定義する。
7. OAuth、Session、Invite、cross-project参照、途中権限失効、最後のAdminを含む認証・認可Matrixを確定する。
8. 自動Artifact、AI Provider、Repository由来Commandの三つの送信経路ごとにPrivacy／egress境界を定義する。
9. Capability、複数Work Area、Task Group、複数Runnerの受領predicateと原子的受領条件を統合する。
10. 否定系・障害系ACを追加し、規範要件からTest／EvidenceまでTraceabilityを付ける。
11. 容量Envelope、RPO、RTO、Audit／Metrics／AlertをRelease Readiness条件へ追加する。
12. VPS／Backup／RestoreをFeature Freeze前へ移す案、Release Cutline、P0変更、提供形態変更、延期の選択肢を比較し、明示的に決定した後で工程表を更新する。

## 11. 良い点

- Control Serverを状態管理の権威、Local Runnerを実行境界とする責務分離が明確である。[requirements-draft.md:69-128](./requirements-draft.md#L69-L128)
- Claim、Lease、Change Reservation、Checkpoint、Human Gateを別概念として整理し、通常の一時停止ではLeaseだけを解放する原則が明確である。[requirements-draft.md:244-283](./requirements-draft.md#L244-L283)
- Taskの利用者向けStatusと、Supervisor、Explore、Implementation等の内部Phaseを分離している。[requirements-draft.md:392-440](./requirements-draft.md#L392-L440)
- Runner切断時に別Runnerへ自動移行せず、同じRunner上のWorktreeを確認して新Executionとして再開する安全側の方針が一貫している。[requirements-draft.md:625-637](./requirements-draft.md#L625-L637)
- Repositoryが異なることを`NO_CONFLICT`の十分条件にせず、API契約やData Modelの意味上の関係を扱っている。[requirements-draft.md:763-777](./requirements-draft.md#L763-L777)
- Analyzer Coverageを絶対ゲートにせず、具体的な未確認事項を基準にExploreへ送る方針は適切である。[requirements-draft.md:822-834](./requirements-draft.md#L822-L834)
- Integration ConfirmationとMap Change Approvalを分離し、Evidenceなしの統合確定とDONE強制変更を禁止している。[requirements-draft.md:540-577](./requirements-draft.md#L540-L577)
- Cancel時のExecution無効化、中央占有解放、Remote未確認時のReservation維持、Artifact／Worktree保持は具体的に定義されている。[requirements-draft.md:974-1010](./requirements-draft.md#L974-L1010)
- Server発操作IDについて、同一IDの重複実行禁止、異内容拒否、Git結果喪失時の実状態確認が明記されている。[requirements-draft.md:1277-1283](./requirements-draft.md#L1277-L1283)
- Private Repositoryの全文、完全Diff、Raw Log、未加工AI CLI出力をLocal Runnerへ残し、手動共有時にpreviewを要求するPrivacy境界は有効である。[requirements-draft.md:1328-1359](./requirements-draft.md#L1328-L1359)
- Project AdminのRepository登録とRunner Ownerのローカル実行許可の双方を要求し、未知の第三者RepositoryをMVP外としている。[requirements-draft.md:655-671](./requirements-draft.md#L655-L671)
- Securityや整合性条件を日程上の理由で黙って緩和せず、Scope変更または延期を明示決定事項としている方針は妥当である。[requirements-draft.md:1583-1593](./requirements-draft.md#L1583-L1593)
