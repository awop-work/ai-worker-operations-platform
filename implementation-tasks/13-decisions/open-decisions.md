# B-01〜B-09 決定管理簿

この文書は、`requirements/13-decisions.md` 21.2の未決定事項を承認まで追跡するための管理簿である。要件、チケット、受け入れ条件を上書きせず、承認済みの値だけを正本へ反映する。

- `OPEN`の項目は未承認であり、候補、現行初期値、実測値を決定とみなさない。
- 「影響チケット」は変更を受ける範囲、「期限 / Gate」は承認記録がなければ進めてはならない地点を表す。
- 決定責任者と必須Reviewは個人名ではなく役割で記録する。AI WorkerとSupervisorは承認者にしない。
- `Revision`は決定内容の版番号で、承認済みの項目を改訂するときは承認履歴の最新値より大きい番号へ進める。
- `最終決定値`は承認された値または同一の参照を記録する機械検査用の欄であり、`OPEN`では`未承認`とする。`APPROVED`では承認履歴の「決定内容または参照」と同じ正規化値にする。
- `Decision Hash`は決定責任者、必須Review、期限、決定項目、影響チケット、現行初期値、最終決定値、反映先から計算するSHA-256値である。`OPEN`では`-`、`APPROVED`では現在の値と最新承認履歴の値を一致させる。
- 契約、外部Resource作成、Appleその他の外部サービスへの送信は、この文書の承認とは別に、対象、操作、データ、影響範囲を示してユーザーの許可を得る。

## B-01

- 状態: `APPROVED`
- Revision: `1`
- 決定責任者: `Product責任者`
- 必須Review: `運用担当`
- 期限 / Gate: `AWOP-09-04`でBranding文言を確定する前、かつ`AWOP-10-01`で公開環境の外部Resourceを作成する前。承認記録がない場合、この二つの作業でService名またはDomain名を固定しない。
- 選択肢または決める項目: Service表示名、正式展開名、CLI名の予約、Production origin、Landing／Login／認証後画面の同一Origin構成、招待URLとTLS対象、取得不能・取得価格不受容時の再決定方法。
- 影響チケット: `AWOP-09-04`, `AWOP-09-07`, `AWOP-10-01`
- 現行初期値: 承認前はService名、取得対象Domain、契約先が未決定で、XServer Domainを候補としていた。
- 最終決定値: Service表示名=AWOP、正式展開名=AI Worker Operations Platform、CLI名=awop（名称予約のみ）、Production origin=https://awop.app、Landing／Login／認証後画面はhttps://awop.app/の同一Origin配下のRoute、招待URLはhttps://awop.app配下、TLS対象Domain=awop.app、取得できない場合または取得価格が受容できない場合は代替Domainへ自動移行せずB-01をOPENへ戻して再決定する
- 承認記録: 承認日時=2026-08-30T13:07:46Z、Product責任者が決定し、運用担当が必須Reviewを完了した。Domain調査EvidenceはGoogle Registry RDAPでawop.appがnot foundだったこと。最終的な取得可否と価格は契約時にRegistrarで再確認する。Repository Evidence: implementation-tasks/13-decisions/tickets/AWOP-13-13-b01-service-domain-decision.md
- Decision Hash: `sha256:c2b21ddbb111a8965d1feb7aed20de04068286d7d1cccf330bd79aa3a32400bf`
- 反映先: `requirements/13-decisions.md`、Brandingを定義する要件、`AWOP-09-04`、招待メール境界を定義する要件、`AWOP-09-07`、公開構成を定義する要件、`AWOP-10-01`。

## B-02

- 状態: `APPROVED`
- Revision: `1`
- 決定責任者: `Product責任者`
- 必須Review: `Project・権限実装担当`
- 期限 / Gate: `AWOP-13-14`でWork Area／Capabilityの廃止方針を反映する前。以後の招待、受領、設定画面は廃止済みの担当範囲を参照しない。
- 選択肢または決める項目: 旧B-02で検討した新規Project作成者と招待Memberへの技術領域の初期値を採用せず、担当と受領をどの条件で判定するか。
- 影響チケット: `AWOP-13-14`, `AWOP-02-05`, `AWOP-06-01`, `AWOP-09-04`
- 現行初期値: 旧B-02で検討していたWork Area、Capability、一体変更集合の初期値は廃止対象。Task受領は明示Assignee、Membership、Role／Permission、依存、競合、Queue、Runner／Repository Binding、空き枠で判定する。
- 最終決定値: Capabilityを設けない。User、Task、Task GroupにCapabilityまたはrequired Work Areaを保存せず、技術領域を担当候補・割当・受領条件に使わない。TaskはProject AdminまたはMemberが明示的にAssigneeを設定した後に受領でき、ViewerはRequest／Taskの作成・割当・受領・実行ができない。Task Groupは子TaskごとにAssigneeを設定する。
- 承認記録: 承認日時=2026-08-30T18:46:19Z、Product責任者が廃止方針を決定し、Project・権限実装担当が必須Reviewを完了した。Evidence: `implementation-tasks/13-decisions/tickets/AWOP-13-14-remove-work-area-capability.md`
- Decision Hash: `sha256:0c43af8e6f54f232527a6cb42df6995e3e8fab327604b8ec69e2822d2f10d427`
- 反映先: `requirements/13-decisions.md`、`requirements/02-project-access.md` 4.3・4.4、`requirements/03-request-contract.md` 5.1・6.4、`requirements/06-task-assignment.md` 9.1〜9.3、`requirements/12-acceptance-scenarios.md` AC-06、`implementation-tasks/13-decisions/A-DECISION-MAPPING.md`、`implementation-tasks/13-decisions/TRACEABILITY.md`。

## B-03

- 状態: `APPROVED`
- Revision: `1`
- 決定責任者: `Product責任者`
- 必須Review: `Local Runner実装担当`, `運用担当`
- 期限 / Gate: `AWOP-05-09`、`AWOP-07-11`、`AWOP-09-03`へ承認値を反映し、`AWOP-12-05`の正式な複数ユーザーEnd-to-End Testを開始する前。承認までは失敗経路を仮の回数や最終文言で合否判定しない。
- 選択肢または決める項目: Cancel済みTaskを持つRunnerの再接続時に、旧ExecutionのAI CLI、Test、Build、Repository由来Commandのprocess group消滅確認とWorktree破棄対象化を行うローカル後処理の試行回数、間隔、上限後状態、理由Code、画面文言、解除手順を固定する。Worktree自動削除、PR Close、Remote Branch削除、Revert、Task retry、新しいCheckpoint・Test・Diff作成は含めない。
- 影響チケット: `AWOP-05-09`, `AWOP-05-09-C1`, `AWOP-05-09-C2`, `AWOP-05-09-C3`, `AWOP-07-11`, `AWOP-07-11-C2`, `AWOP-09-03`, `AWOP-09-03-C1`, `AWOP-09-03-C2`, `AWOP-12-05`
- 現行初期値: Cancel済みTaskを再開せず、旧Process終了とWorktreeの破棄対象化が完了するまで新しいTaskを受領しない安全条件は確定済み。後処理の再試行回数、間隔、上限後の画面文言は未確定。
- 最終決定値: Cancel済みTaskを持つRunnerが再接続した際、旧ExecutionのAI CLI、Test、Build、Repository由来Commandのprocess groupを終了して消滅を確認し、stale Resultと再開を拒否し、Task用Worktreeを破棄対象として記録する。再接続直後に1回実行し、失敗時は5秒固定間隔で3回再試行する（合計4 attempt）。再試行中と上限到達後はRunner接続を維持してAvailabilityをPAUSEDにし、新しいTask受領とAVAILABLE遷移を拒否する。上限後の理由CodeはCANCEL_CLEANUP_FAILEDとする。上限後もHeartbeat、状態表示、手動再試行を許可し、Ownerが原因を解消して手動再試行し、全段階の完了確認後だけAVAILABLEへ戻せる。画面Titleは「Cancel後のローカル整理を完了できませんでした」とし、失敗段階、安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名を示す。絶対Path、Raw Log、Command出力、Secretは表示しない。操作は「再試行」と「手順を表示」に限定し、process終了失敗ではRunner再起動、必要ならMac再起動、Worktree破棄対象化失敗ではDisk、Repository access、Permission確認を案内する。解消しなければ診断IDとVersionを運用担当へ渡す。Worktree自動削除、PR Close、Remote Branch削除、Revert、Task retry、新しいCheckpoint・Test・Diff作成は行わない。
- 承認記録: 承認日時=2026-08-30T19:23:00Z、Product責任者が決定し、Local Runner実装担当と運用担当が必須Reviewを完了した。Evidence: `implementation-tasks/13-decisions/tickets/AWOP-13-15-b03-b04-approved-decisions.md`。
- Decision Hash: `sha256:f5f400cf178a149ec31bbf97592863caa818f38656201bc34ac5638ca48793de`
- 反映先: `requirements/13-decisions.md`、`requirements/05-local-runner.md`、`requirements/07-conflict-and-gates.md`、`requirements/09-interface-and-artifacts.md` 14、`requirements/12-acceptance-scenarios.md` AC-08・AC-18・20.1、`AWOP-05-09`、`AWOP-05-09-C1`、`AWOP-05-09-C2`、`AWOP-05-09-C3`、`AWOP-07-11`、`AWOP-07-11-C2`、`AWOP-09-03`、`AWOP-09-03-C1`、`AWOP-09-03-C2`、`AWOP-12-05`、`implementation-tasks/13-decisions/ACTION-MATRICES.md`、`implementation-tasks/13-decisions/QUALITY-DECISIONS.md`、`implementation-tasks/13-decisions/TRACEABILITY.md`、`implementation-tasks/EXECUTION_ORDER.md`。

## B-04

- 状態: `APPROVED`
- Revision: `1`
- 決定責任者: `運用担当`
- 必須Review: `Security担当`, `Product責任者`
- 期限 / Gate: `AWOP-09-08`、`AWOP-09-10`、`AWOP-10-03`、`AWOP-10-08`で承認値を反映した保存、Audit、Backup、容量管理を実装する前。
- 選択肢または決める項目: Artifactの保存対象、Project・添付・構造化Artifactの容量上限、Metadata・Audit・添付本体の保持と削除起点・猶予・再試行、削除後Metadata、Storage暗号化、添付暗号化方式、Version付き鍵の管理、Backup頻度・成功世代・削除・復元時の削除記録再適用を固定する。B-07の外部Backup先、契約先、配置地域、実際に使う製品は含めない。
- 影響チケット: `AWOP-09-08`, `AWOP-09-08-C0`, `AWOP-09-08-C1`, `AWOP-09-10`, `AWOP-09-10-C0`, `AWOP-09-10-C1`, `AWOP-10-03`, `AWOP-10-03-C0`, `AWOP-10-03-C1`, `AWOP-10-08`, `AWOP-10-08-C0`, `AWOP-10-08-C1`, `AWOP-13-07`
- 現行初期値: 構造化Artifactと確認済み添付だけをControl Serverへ保存し、完全Diff、Raw Log、Build Artifact、未加工SessionはLocal Runnerへ保持する。初期リリースは一つのArtifact Volumeを使う。容量、保持期間、削除手順、保存時暗号化方式は未確定。
- 最終決定値: Control Serverへ保存するのは構造化ArtifactとUser確認済み添付だけとし、完全Diff、Raw Log、Build Artifact、未加工SessionはLocal Runnerに置き、QuotaとBackup対象から除外する。容量上限はProject合計1 GiB、User確認済み添付1件25 MiB、構造化Artifact1件1 MiBとし、上限到達時は新規保存を拒否して自動削除せず、完了必須Artifactを保存できないTaskは完了させない。構造化Artifact MetadataとArtifact lifecycle AuditはProject存続中に自動削除しない。添付本体の保持起点は、関連Taskが終端状態になり、かつTask、Human Gate、Decision、Release Evidence等の有効参照がなくなった時点の遅い方とする。0〜60日は通常保持、60日目にPENDING_DELETION、60〜90日は30日の猶予、90日目に有効参照を再確認して削除する。猶予中に有効参照が戻れば削除予定を自動解除する。削除失敗はDELETE_FAILEDとして本体を保持し、削除済みと記録せず翌日に再試行する。予定化、解除、成功、失敗、再試行をAuditへ追記する。強制削除機能は初期リリースに含めない。添付本体削除後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由、Audit Eventを保持する。Download／Exportなど未定義の利用機能を追加しない。DBとArtifact Volumeは暗号化Storageを使い、添付本体はArtifactごとのrandom IVと認証Tagを持つAES-256-GCMで暗号化し、BackupはVPS外送信前に別鍵で暗号化する。鍵はVersionを持ち、Repository、DB、Artifact、Backupへ保存せず、初期リリースでは運用者のmacOS KeychainとOffline recovery copyで管理する。Secret、鍵、IV、認証Tagその他の暗号化内部値を画面・Log・Auditへ出さない。DBとArtifactを同じ整合点で1日1回Backupし、直近3回の成功世代を保持し、4世代目の成功後に最古を削除する。Backup失敗時は既存の最終成功世代を削除せず異常を通知する。古いBackupを部分書換えせず、削除済みArtifactを新世代へ含めず、削除記録をBackupへ含め、復元時はArtifactを提供する前に削除記録を再適用する。復元は障害復旧時に運用者が手動実行し、本番公開前に復元Testを一度行う。個別Artifact復元、User向け復元、自動復元、外部KMSは初期リリースに含めない。外部Backup先、契約先、配置地域、実際に使うStorage／Backup製品はB-07に残す。
- 承認記録: 承認日時=2026-08-30T19:23:00Z、運用担当が決定し、Security担当とProduct責任者が必須Reviewを完了した。Evidence: `implementation-tasks/13-decisions/tickets/AWOP-13-15-b03-b04-approved-decisions.md`。
- Decision Hash: `sha256:31491b5069c0743666a3738baf7b308858b8b5f4c5a809d1743515e74c057136`
- 反映先: `requirements/13-decisions.md`、`requirements/09-interface-and-artifacts.md`、`requirements/10-deployment-and-quality.md`、`requirements/12-acceptance-scenarios.md` AC-10・AC-17・AC-21・20.1、`docs/adr/0002-database-table-definitions.md`、`AWOP-09-08`、`AWOP-09-08-C0`、`AWOP-09-08-C1`、`AWOP-09-10`、`AWOP-09-10-C0`、`AWOP-09-10-C1`、`AWOP-10-03`、`AWOP-10-03-C0`、`AWOP-10-03-C1`、`AWOP-10-08`、`AWOP-10-08-C0`、`AWOP-10-08-C1`、`AWOP-13-07`、`implementation-tasks/13-decisions/ACTION-MATRICES.md`、`implementation-tasks/13-decisions/QUALITY-DECISIONS.md`、`implementation-tasks/13-decisions/TRACEABILITY.md`、`implementation-tasks/EXECUTION_ORDER.md`。

## B-05

- 状態: `APPROVED`
- Revision: `1`
- 決定責任者: `Product責任者`
- 必須Review: `Workflow・Git実装担当`, `Security担当`
- 期限 / Gate: `AWOP-04-09`と`AWOP-04-10`で通常Projectの設定初期化を固定する前、かつ`AWOP-09-04`でProject設定画面を結合する前。
- 選択肢または決める項目: 通常Project作成時の自動Commit、自動Push、Draft PR自動作成それぞれのON／OFF、三つを独立設定として保持するか、後続操作をONにした場合の前段操作との整合、OFF時の手動実行、初期値を利用者へ説明する文言、明示設定前の自動書込み禁止。
- 影響チケット: `AWOP-04-09`, `AWOP-04-09-D0`, `AWOP-04-10`, `AWOP-04-10-D0`, `AWOP-09-04`, `AWOP-09-04-C2`
- 現行初期値: 三つの設定を独立したON／OFFとして持ち、OFFでも同じFinalizerをWebから手動実行できる契約は確定済み。Demo Projectは三つともON。通常Projectの三つの既定値は承認前は未確定。
- 最終決定値: 通常Project作成時の自動Commit、自動Push、Draft PR自動作成はすべてOFFとする。Demo Projectは三つともONを維持する。三つの設定はProject単位の独立したON／OFFとして保持し、OFFは操作禁止を意味しないため、Task AssigneeはWebから同じFinalizerを手動実行できる。自動／手動を問わず、Commit完了後だけPush、Push完了後だけDraft PRを許可し、後段だけをONにしても前段未完了を自動補完または迂回しない。自動／手動のどちらにもTaskごとの追加Human Gateを設けず、既存のSnapshot照合、Operation ID、再送、Audit、安全停止を共通利用する。通常Projectの初期値は三操作が無効で必要に応じてProject設定で有効化でき、無効のままでも手動実行できると説明する。Force Push、自動Merge、Git CredentialのControl Server保存、GitHub操作の新規実行、外部Repository接続は本決定に含めない。
- 承認記録: 承認日時=2026-08-30T20:24:35Z、Product責任者が決定し、Workflow・Git実装担当とSecurity担当が必須Reviewを完了した。単独で開発を進める同一の開発責任者が各役割を記録上分離して完了したものであり、人数を増やしたものではない。Evidence: `implementation-tasks/13-decisions/tickets/AWOP-13-16-b05-git-automation-defaults.md`。
- Decision Hash: `sha256:ad6072784b1b8bac5e8ffef699d0bbd6422a66ba459f738ae21c891db1518664`
- 反映先: `requirements/13-decisions.md`、`requirements/04-workflow.md` 7.7、`requirements/11-release-plan.md` 19.1、`requirements/12-acceptance-scenarios.md` AC-13・20.1、`docs/adr/0002-database-table-definitions.md`、`AWOP-04-09`、`AWOP-04-09-D0`、`AWOP-04-10`、`AWOP-04-10-D0`、`AWOP-09-04`、`AWOP-09-04-C2`、`implementation-tasks/13-decisions/ACTION-MATRICES.md`、`implementation-tasks/13-decisions/QUALITY-DECISIONS.md`、`implementation-tasks/13-decisions/TRACEABILITY.md`。

## B-06

- 状態: `APPROVED`
- Revision: `1`
- 決定責任者: `運用担当`
- 必須Review: `Local Runner実装担当`, `Security担当`
- 期限 / Gate: `AWOP-05-03-D0`でKeychain itemのaccess・配布Policyを確定する前、`AWOP-05-03-D3`で実macOS Keychain検証を開始する前、かつ`AWOP-05-10`の公開ベータ向け配布物作成と配布テストを開始する前。`AWOP-13-04`のSpike結果を判断材料にし、承認されていない配布経路や署名方式を採用しない。
- 選択肢または決める項目: 初期リリースの配布形式・正式配布入口・対応macOS／CPU・Node.js runtime同梱、Developer ID Application署名とnotarization、証明書Private Key管理、User scopeのinstall・手動更新・uninstall、LaunchAgent・Pairing、安全停止、初期Release外の配布方式を固定する。
- 影響チケット: `AWOP-05-03-D0`, `AWOP-05-03-D3`, `AWOP-05-04`, `AWOP-05-04-C0`, `AWOP-05-10`, `AWOP-05-10-C0`, `AWOP-05-10-C1`, `AWOP-09-04`, `AWOP-09-04-C2`, `AWOP-13-04`
- 現行初期値: 初期対応OSはmacOSで、LaunchAgent起動、KeychainへのCredential保存、手動再配布を許容する要件がある。Installerと自動Updateは追加機能扱い。配布形式、Code Signing、notarization、対応CPU・macOS版、Node.js runtime同梱、install・uninstall境界は未確定。
- 最終決定値: 配布入口=awop.appと同一OriginのRunner設定・CLI利用手順ページ（現行Version、対応環境、SHA-256 checksum、署名・notarization確認方法、Version付きZIPへのDownload Link、install・手動更新・uninstall手順を掲載）。初期配布物=Apple Silicon上のmacOS 26.x向けのDeveloper ID Application署名・Apple notarization成功確認済みRunner Host bundleと、RepositoryのNode.js engine条件を満たす固定VersionのNode.js 24 runtimeを含むVersion付きZIP。Node.js事前導入、管理者権限、System-wide install、自動Updateは要求しない。対応環境=Apple Silicon上のmacOS 26.xのみ。Intel Mac、macOS 25以前、Windows、Linuxは対応済みと表示しない。証明書Private Key管理者=運用担当。Private Keyは運用担当のmacOS KeychainとOffline recovery copy以外へ保存せず、Repository、Control Server、配布物、Log、Audit、Summaryへ含めない。install=User scopeのみとし、Download、checksum・署名・notarization確認、AWOP所有のVersion付きDirectoryへの展開、current Versionの原子的切替、User LaunchAgent登録、TerminalからのPairingを同一手順で案内する。手動更新=同じページから新Versionを取得して検証後にRunner停止、Version付きDirectory展開、local state migration、current Version切替、PAUSED再起動。失敗時は旧Versionと旧stateを保持して安全停止し、自動Updateや無確認の上書きを行わない。uninstall=対象Runner停止後にUser LaunchAgent、AWOP配布物、AWOP所有local state、対象Runner Device Credentialを対象確認して削除する。Repository、通常Worktree、Git／AI CLI Credential、他Runnerの状態は削除しない。Server側Runner失効を確認できなければ利用可能状態にせずOwnerへ削除・失効を要求する。Runner Hostと同梱実行物はDeveloper ID Applicationで署名し、各VersionをApple notarizationへ提出して成功を確認し、取得物をGatekeeper検証可能にする。未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗は成功扱いにせずProduction RunnerをDISABLED／RELEASE_BLOCKERに保つ。Installer、DMG／PKG、Homebrew、GitHub Releases、自動Update、差分Update、System-wide daemon、root実行は初期Releaseに含めない。署名証明書取得・Import、Apple notarization送信、配布物Upload、実Keychain操作、LaunchAgent永続登録、実macOS試験、外部Service接続は本Decision反映では実行せず、後続Ticketで対象・送信Data・副作用を個別承認する。
- 承認記録: 承認日時=2026-08-30T20:53:20Z、運用担当が決定し、Local Runner実装担当とSecurity担当が必須Reviewを完了した。同一の開発責任者が各役割を記録上分離してReviewを完了したものであり、人数を増やしたものではない。Evidence: `implementation-tasks/13-decisions/tickets/AWOP-13-17-b06-runner-distribution-signing.md`。
- Decision Hash: `sha256:df24e588fcb6c00af71e29cadf02ae6c722862b344fce4bd2d16b399afcd6b39`
- 反映先: `requirements/13-decisions.md`、`requirements/05-local-runner.md` 8.1・8.2・8.7、`requirements/11-release-plan.md` 19.1・19.2・19.3・19.4・19.5、`requirements/12-acceptance-scenarios.md` AC-17・20.1、`docs/adr/0002-database-table-definitions.md`、`docs/adr/0003-local-runner-safety-boundary.md`、`AWOP-05-03-D0`、`AWOP-05-03-D3`、`AWOP-05-04`、`AWOP-05-04-C0`、`AWOP-05-10`、`AWOP-05-10-C0`、`AWOP-05-10-C1`、`AWOP-09-04`、`AWOP-09-04-C2`、`implementation-tasks/13-decisions/ACTION-MATRICES.md`、`implementation-tasks/13-decisions/QUALITY-DECISIONS.md`、`implementation-tasks/13-decisions/TRACEABILITY.md`。`AWOP-13-04`のSpike制約はEvidenceとして参照する。

## B-07

- 状態: `APPROVED`
- Revision: `1`
- 決定責任者: `運用担当`
- 必須Review: `Security担当`, `Product責任者`
- 期限 / Gate: `AWOP-10-01`でStagingまたは公開環境のVPS・Domain・DNS・TLS Resourceを作成または契約する前、`AWOP-10-03`でVPS外Backup先を作成またはBackup Dataを送信する前、`AWOP-10-08`で2 GB不合格後の4 GB再検証を判定する前。B-07承認とは別に、各外部操作は対象Resource、設定、送信Data、費用、副作用の明示承認を要する。
- 選択肢または決める項目: VPS、Domain、外部Backup先の契約先、契約時点の構成・料金・Data配置、支払・更新責任、非公開・暗号化・保持の外部境界、移行・解約方針、および本Decisionで実行しないResource操作を決める。B-04の保持・暗号化方式とB-08のTiming値は変更しない。
- 影響チケット: `AWOP-09-08`、`AWOP-09-08-C0`、`AWOP-09-10`、`AWOP-09-10-C0`、`AWOP-09-10-C1`、`AWOP-10-01`、`AWOP-10-03`、`AWOP-10-03-C0`、`AWOP-10-03-C1`、`AWOP-10-08`、`AWOP-10-08-C1`、`AWOP-10-10`、`AWOP-10-11`、`AWOP-13-07`、`AWOP-13-18`
- 現行初期値: 一台の小規模VPS、Ubuntu LTS、Caddy、単一Active Controller、KAGOYA CLOUD VPS 2 GB構成、awop.app、VPS外Backupを想定していたが、契約先、構成、料金、Data配置、Registrar、外部Backup製品、支払・更新、移行・解約は未承認だった。
- 最終決定値: VPS=KAGOYA CLOUD VPS Ubuntu Server 24.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GB、初期費用無料、日額28円、月額上限770円の日額・月額契約。2 GB構成がAWOP-10-08のLoad・Soak・再起動・Backup容量試験で不合格ならB-04 Quotaを変更せず、同じKAGOYA CLOUD VPSの4 vCPU、4 GB memory、NVMe SSD 600 GB、日額63円、月額上限1,760円へ変更して再検証し、4 GB不合格または安全な変更不可ならB-07をOPENへ戻して再決定。Application、PostgreSQL、Artifact VolumeのData配置国=日本。契約直前に国内配置、価格、構成を確認し不一致なら契約しない。Production Domain=awop.app、Registrar=Porkbun LLC、1年登録。購入直前に登録可能、非Premium、初年度8.75 USD以下、更新・移管14.93 USD以下を再確認し不成立ならB-01とB-07をOPENへ戻して再決定。Domainは自動更新、Registrar Lock、2要素認証を有効にし、登録者Email・支払方法を更新可能にして更新日の60日前までに更新価格・支払方法を再確認し、RegistrarとAuthoritative DNSを固定結合せずAuthorization Codeを取得できる契約を維持。VPS外Backup先=Amazon S3 Standard、Asia Pacific (Tokyo)、ap-northeast-1。最初の50 TBまで保存0.025 USD／GB-month、PUT・COPY・POST・LIST 0.0047 USD／1,000 requests、GETその他0.0037 USD／10,000 requests。S3 Bucketは非公開、BackupはVPS外送信前にB-04の別鍵で暗号化し、同じ整合点のDB・Artifact・Checksum・削除記録を一世代で保存、直近3成功世代を保持し4世代目成功後だけ最古を削除し、失敗時は最終成功世代を削除しない。S3 Versioning、Object Lock、追加Replication、Glacier、複数Backendは初期構成へ追加しない。契約・支払・自動更新・月次請求確認・解約・移行の責任者=運用担当。専用Account、2要素認証、最小権限、Offline recovery情報を使う。VPS移行は最終Backup、Checksum、隔離環境の復元、DNS切替、旧VPS書込み停止、新VPS受入確認後だけ旧VPSを削除。Domain移管は登録状態、移管Lock、DNSSEC、Authorization Code、更新期限を確認。Backup先移行は暗号化済み3成功世代を新保存先へ移し復元成功後だけ旧Bucket・旧契約を削除。契約、Account作成、購入・移管、VPS・S3・DNS・TLS Resource作成、支払情報登録、Credential発行、Data Upload、削除、外部設定変更は本Decisionで実行せず、後続Ticketの対象・送信Data・費用・副作用に対する明示承認後に行う。Password、API Key、支払情報、個人情報、SecretはRepository、Ticket、Summary、Log、Auditへ保存しない。
- 承認記録: 承認日時=2026-08-30T21:24:09Z、運用担当が決定し、Security担当とProduct責任者が必須Reviewを完了した。Evidence: `implementation-tasks/13-decisions/tickets/AWOP-13-18-b07-external-resources.md`。
- Decision Hash: `sha256:af87c44bc14c6cc2eb4769dc1491542faa000aa6f64e149fd6263ed2bb107b35`
- 反映先: `requirements/13-decisions.md`、`requirements/10-deployment-and-quality.md`、`requirements/11-release-plan.md`、`docs/adr/0002-database-table-definitions.md`、`implementation-tasks/10-deployment-and-quality/README.md`、`AWOP-09-08`、`AWOP-09-08-C0`、`AWOP-09-10`、`AWOP-09-10-C0`、`AWOP-09-10-C1`、`AWOP-10-01`、`AWOP-10-03`、`AWOP-10-03-C0`、`AWOP-10-03-C1`、`AWOP-10-08`、`AWOP-10-08-C1`、`AWOP-10-10`、`AWOP-10-11`、`implementation-tasks/13-decisions/ACTION-MATRICES.md`、`implementation-tasks/13-decisions/QUALITY-DECISIONS.md`、`implementation-tasks/13-decisions/TRACEABILITY.md`、`implementation-tasks/13-decisions/open-decisions.md`、`AWOP-13-18`。

## B-08

- 状態: `OPEN`
- Revision: `1`
- 決定責任者: `Local Runner実装担当`
- 必須Review: `運用担当`, `Product責任者`
- 期限 / Gate: `AWOP-05-10`で実測結果を記録した後、`AWOP-12-05`の正式な複数ユーザーEnd-to-End Testで合否判定する前。
- 選択肢または決める項目: 現行のHeartbeat間隔、OFFLINE判定、Lease更新不能から停止開始まで、正常停止猶予を維持するか変更するか。実測条件、観測値、安全余裕、変更時の受け入れ境界も記録する。
- 影響チケット: `AWOP-05-09`, `AWOP-05-10`, `AWOP-12-05`, `AWOP-13-07`
- 現行初期値: Heartbeatは10秒間隔、最後のHeartbeatから30秒でOFFLINE、Leaseを60秒更新できなければ停止開始、停止開始後30秒以内に正常停止しなければ強制終了。これらを実測後も維持するかは未確定。
- 最終決定値: 未承認
- 承認記録: 未承認。承認時に末尾の承認履歴へ日時、役割、決定内容、Evidenceを追記する。
- Decision Hash: `-`
- 反映先: `requirements/13-decisions.md`、`requirements/05-local-runner.md` 8.4、`requirements/07-conflict-and-gates.md` 12.5、`AWOP-05-09`、`AWOP-05-10`、`AWOP-12-05`、`AWOP-13-07`。

## B-09

- 状態: `OPEN`
- Revision: `1`
- 決定責任者: `Control Plane実装担当`
- 必須Review: `運用担当`, `Product責任者`
- 期限 / Gate: `AWOP-10-08-C0`でProject単位・サービス全体のAdmission、予約安全容量、Project公平性のLoad Dataを記録し、`AWOP-10-08-C1`で2 GB Soakと必要な4 GB再検証を完了してから、Production開始と`AC-23`の正式受入を判定する前。
- 選択肢または決める項目: Runnable Queueと高負荷Job QueueのProject単位・サービス全体上限、同時実行数、Heartbeat・Cancel・Lease失効・safe stop・Execution Result／Report受領の予約容量、上限時の理由Code・再試行可能時刻、Project公平Scheduler、2 GB不合格時の4 GB再検証結果とProduction合否閾値を決める。推測値を先にProductionへ固定しない。
- 影響チケット: `AWOP-02-09`, `AWOP-06-09`, `AWOP-10-08`, `AWOP-10-08-C0`, `AWOP-10-08-C1`, `AWOP-12-02`, `AWOP-12-04`, `AWOP-12-05`, `AWOP-12-07`, `AWOP-13-20`
- 現行初期値: Project単位・サービス全体のBounded Queue／Job、Safety operationの予約容量または分離Queue、安定した拒否理由Code・再試行可能時刻、Project公平Schedulerを採用する方針は確定している。具体的な上限、同時実行数、予約量、待機・再試行値、遅延・拒否率・飢餓の合否閾値は未確定。
- 最終決定値: 未承認
- 承認記録: 未承認。承認時に末尾の承認履歴へ日時、役割、決定内容、Evidenceを追記する。
- Decision Hash: `-`
- 反映先: `requirements/02-project-access.md`、`requirements/06-task-assignment.md`、`requirements/07-conflict-and-gates.md`、`requirements/10-deployment-and-quality.md`、`requirements/12-acceptance-scenarios.md`、`requirements/13-decisions.md`、`docs/adr/0002-database-table-definitions.md`、`implementation-tasks/02-project-access/README.md`、`implementation-tasks/02-project-access/tickets/AWOP-02-09-service-wide-repository-ownership.md`、`implementation-tasks/06-task-assignment/README.md`、`implementation-tasks/06-task-assignment/tickets/AWOP-06-09-project-fair-admission.md`、`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-capacity-test.md`、`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-C0-load-data-metrics.md`、`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-C1-soak-capacity-decision.md`、`implementation-tasks/13-decisions/A-DECISION-MAPPING.md`、`implementation-tasks/13-decisions/TRACEABILITY.md`

## 承認と反映の手順

1. 担当者は、選択肢、根拠、非採用案、実測結果または見積もり、影響先をこの管理簿へ記載する。候補調査だけで外部契約やResource作成を行わない。
2. 決定責任者と必須Review担当が内容を確認する。全員の確認前は`OPEN`を維持する。
3. 承認時は対象項目を`APPROVED`へ変更し、「最終決定値」を承認された値または同一の参照へ更新する。「承認記録」は承認日時、承認した役割、決定の要約、EvidenceへのRepository相対Pathで更新する。最終決定値を含む現在の決定内容から`Decision Hash`を計算し、Revision、決定責任者、必須Review、Decision Hashを下の承認履歴へ追記する。承認履歴の「決定内容または参照」には最終決定値と同じ値を記録し、過去行は書き換えない。
4. `requirements/13-decisions.md`と各項目の「反映先」にある要件、チケット、受け入れ条件、Test、Runbookを同じ変更で更新する。値を利用するチケットは、正本への反映と承認Evidenceを確認してからGateを通過する。
5. `npm run check:decisions`を実行し、B ID、必須欄、影響チケット参照を検査する。変更先の領域に対応するReviewとTestも実行する。
6. 決定を改訂するときは項目を一度`OPEN`へ戻し、Revisionを増やして最終決定値を`未承認`、Decision Hashを`-`へ戻し、新しい承認を得る。承認履歴へ新しい行を追加し、影響先を再反映する。

## 承認履歴

承認されるまで行を追加しない。改訂時は過去行を残し、新しい行を末尾へ追加する。

| B ID | Revision | 承認日時（UTC） | 決定内容または参照 | 決定責任者の役割 | 必須Review | Evidence | 反映した要件・チケット | Decision Hash |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B-01 | 1 | 2026-08-30T13:07:46Z | Service表示名=AWOP、正式展開名=AI Worker Operations Platform、CLI名=awop（名称予約のみ）、Production origin=https://awop.app、Landing／Login／認証後画面はhttps://awop.app/の同一Origin配下のRoute、招待URLはhttps://awop.app配下、TLS対象Domain=awop.app、取得できない場合または取得価格が受容できない場合は代替Domainへ自動移行せずB-01をOPENへ戻して再決定する | Product責任者 | 運用担当 | implementation-tasks/13-decisions/tickets/AWOP-13-13-b01-service-domain-decision.md | requirements/13-decisions.md、requirements/10-deployment-and-quality.md、implementation-tasks/13-decisions/open-decisions.md、implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-04-action-screens.md、implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-01-staging-tls.md、implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-07-invite-mail-adapter.md | sha256:c2b21ddbb111a8965d1feb7aed20de04068286d7d1cccf330bd79aa3a32400bf |
| B-02 | 1 | 2026-08-30T18:46:19Z | Capabilityを設けない。User、Task、Task GroupにCapabilityまたはrequired Work Areaを保存せず、技術領域を担当候補・割当・受領条件に使わない。TaskはProject AdminまたはMemberが明示的にAssigneeを設定した後に受領でき、ViewerはRequest／Taskの作成・割当・受領・実行ができない。Task Groupは子TaskごとにAssigneeを設定する。 | Product責任者 | Project・権限実装担当 | implementation-tasks/13-decisions/tickets/AWOP-13-14-remove-work-area-capability.md | requirements/13-decisions.md、requirements/02-project-access.md、requirements/03-request-contract.md、requirements/06-task-assignment.md、requirements/12-acceptance-scenarios.md、implementation-tasks/13-decisions/TRACEABILITY.md | sha256:0c43af8e6f54f232527a6cb42df6995e3e8fab327604b8ec69e2822d2f10d427 |
| B-03 | 1 | 2026-08-30T19:23:00Z | Cancel済みTaskを持つRunnerが再接続した際、旧ExecutionのAI CLI、Test、Build、Repository由来Commandのprocess groupを終了して消滅を確認し、stale Resultと再開を拒否し、Task用Worktreeを破棄対象として記録する。再接続直後に1回実行し、失敗時は5秒固定間隔で3回再試行する（合計4 attempt）。再試行中と上限到達後はRunner接続を維持してAvailabilityをPAUSEDにし、新しいTask受領とAVAILABLE遷移を拒否する。上限後の理由CodeはCANCEL_CLEANUP_FAILEDとする。上限後もHeartbeat、状態表示、手動再試行を許可し、Ownerが原因を解消して手動再試行し、全段階の完了確認後だけAVAILABLEへ戻せる。画面Titleは「Cancel後のローカル整理を完了できませんでした」とし、失敗段階、安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名を示す。絶対Path、Raw Log、Command出力、Secretは表示しない。操作は「再試行」と「手順を表示」に限定し、process終了失敗ではRunner再起動、必要ならMac再起動、Worktree破棄対象化失敗ではDisk、Repository access、Permission確認を案内する。解消しなければ診断IDとVersionを運用担当へ渡す。Worktree自動削除、PR Close、Remote Branch削除、Revert、Task retry、新しいCheckpoint・Test・Diff作成は行わない。 | Product責任者 | Local Runner実装担当、運用担当 | implementation-tasks/13-decisions/tickets/AWOP-13-15-b03-b04-approved-decisions.md | requirements/13-decisions.md、requirements/05-local-runner.md、requirements/07-conflict-and-gates.md、requirements/09-interface-and-artifacts.md、requirements/12-acceptance-scenarios.md、AWOP-05-09、AWOP-05-09-C1、AWOP-05-09-C2、AWOP-05-09-C3、AWOP-07-11、AWOP-07-11-C2、AWOP-09-03、AWOP-09-03-C1、AWOP-09-03-C2、AWOP-12-05、implementation-tasks/13-decisions/ACTION-MATRICES.md、implementation-tasks/13-decisions/QUALITY-DECISIONS.md、implementation-tasks/13-decisions/TRACEABILITY.md、implementation-tasks/EXECUTION_ORDER.md | sha256:f5f400cf178a149ec31bbf97592863caa818f38656201bc34ac5638ca48793de |
| B-04 | 1 | 2026-08-30T19:23:00Z | Control Serverへ保存するのは構造化ArtifactとUser確認済み添付だけとし、完全Diff、Raw Log、Build Artifact、未加工SessionはLocal Runnerに置き、QuotaとBackup対象から除外する。容量上限はProject合計1 GiB、User確認済み添付1件25 MiB、構造化Artifact1件1 MiBとし、上限到達時は新規保存を拒否して自動削除せず、完了必須Artifactを保存できないTaskは完了させない。構造化Artifact MetadataとArtifact lifecycle AuditはProject存続中に自動削除しない。添付本体の保持起点は、関連Taskが終端状態になり、かつTask、Human Gate、Decision、Release Evidence等の有効参照がなくなった時点の遅い方とする。0〜60日は通常保持、60日目にPENDING_DELETION、60〜90日は30日の猶予、90日目に有効参照を再確認して削除する。猶予中に有効参照が戻れば削除予定を自動解除する。削除失敗はDELETE_FAILEDとして本体を保持し、削除済みと記録せず翌日に再試行する。予定化、解除、成功、失敗、再試行をAuditへ追記する。強制削除機能は初期リリースに含めない。添付本体削除後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由、Audit Eventを保持する。Download／Exportなど未定義の利用機能を追加しない。DBとArtifact Volumeは暗号化Storageを使い、添付本体はArtifactごとのrandom IVと認証Tagを持つAES-256-GCMで暗号化し、BackupはVPS外送信前に別鍵で暗号化する。鍵はVersionを持ち、Repository、DB、Artifact、Backupへ保存せず、初期リリースでは運用者のmacOS KeychainとOffline recovery copyで管理する。Secret、鍵、IV、認証Tagその他の暗号化内部値を画面・Log・Auditへ出さない。DBとArtifactを同じ整合点で1日1回Backupし、直近3回の成功世代を保持し、4世代目の成功後に最古を削除する。Backup失敗時は既存の最終成功世代を削除せず異常を通知する。古いBackupを部分書換えせず、削除済みArtifactを新世代へ含めず、削除記録をBackupへ含め、復元時はArtifactを提供する前に削除記録を再適用する。復元は障害復旧時に運用者が手動実行し、本番公開前に復元Testを一度行う。個別Artifact復元、User向け復元、自動復元、外部KMSは初期リリースに含めない。外部Backup先、契約先、配置地域、実際に使うStorage／Backup製品はB-07に残す。 | 運用担当 | Security担当、Product責任者 | implementation-tasks/13-decisions/tickets/AWOP-13-15-b03-b04-approved-decisions.md | requirements/13-decisions.md、requirements/09-interface-and-artifacts.md、requirements/10-deployment-and-quality.md、requirements/12-acceptance-scenarios.md、docs/adr/0002-database-table-definitions.md、AWOP-09-08、AWOP-09-08-C0、AWOP-09-08-C1、AWOP-09-10、AWOP-09-10-C0、AWOP-09-10-C1、AWOP-10-03、AWOP-10-03-C0、AWOP-10-03-C1、AWOP-10-08、AWOP-10-08-C0、AWOP-10-08-C1、AWOP-13-07、implementation-tasks/13-decisions/ACTION-MATRICES.md、implementation-tasks/13-decisions/QUALITY-DECISIONS.md、implementation-tasks/13-decisions/TRACEABILITY.md、implementation-tasks/EXECUTION_ORDER.md | sha256:31491b5069c0743666a3738baf7b308858b8b5f4c5a809d1743515e74c057136 |
| B-05 | 1 | 2026-08-30T20:24:35Z | 通常Project作成時の自動Commit、自動Push、Draft PR自動作成はすべてOFFとする。Demo Projectは三つともONを維持する。三つの設定はProject単位の独立したON／OFFとして保持し、OFFは操作禁止を意味しないため、Task AssigneeはWebから同じFinalizerを手動実行できる。自動／手動を問わず、Commit完了後だけPush、Push完了後だけDraft PRを許可し、後段だけをONにしても前段未完了を自動補完または迂回しない。自動／手動のどちらにもTaskごとの追加Human Gateを設けず、既存のSnapshot照合、Operation ID、再送、Audit、安全停止を共通利用する。通常Projectの初期値は三操作が無効で必要に応じてProject設定で有効化でき、無効のままでも手動実行できると説明する。Force Push、自動Merge、Git CredentialのControl Server保存、GitHub操作の新規実行、外部Repository接続は本決定に含めない。 | Product責任者 | Workflow・Git実装担当、Security担当 | implementation-tasks/13-decisions/tickets/AWOP-13-16-b05-git-automation-defaults.md | requirements/13-decisions.md、requirements/04-workflow.md 7.7、requirements/11-release-plan.md 19.1、requirements/12-acceptance-scenarios.md AC-13・20.1、docs/adr/0002-database-table-definitions.md、AWOP-04-09、AWOP-04-09-D0、AWOP-04-10、AWOP-04-10-D0、AWOP-09-04、AWOP-09-04-C2、implementation-tasks/13-decisions/ACTION-MATRICES.md、implementation-tasks/13-decisions/QUALITY-DECISIONS.md、implementation-tasks/13-decisions/TRACEABILITY.md | sha256:ad6072784b1b8bac5e8ffef699d0bbd6422a66ba459f738ae21c891db1518664 |
| B-06 | 1 | 2026-08-30T20:53:20Z | 配布入口=awop.appと同一OriginのRunner設定・CLI利用手順ページ（現行Version、対応環境、SHA-256 checksum、署名・notarization確認方法、Version付きZIPへのDownload Link、install・手動更新・uninstall手順を掲載）。初期配布物=Apple Silicon上のmacOS 26.x向けのDeveloper ID Application署名・Apple notarization成功確認済みRunner Host bundleと、RepositoryのNode.js engine条件を満たす固定VersionのNode.js 24 runtimeを含むVersion付きZIP。Node.js事前導入、管理者権限、System-wide install、自動Updateは要求しない。対応環境=Apple Silicon上のmacOS 26.xのみ。Intel Mac、macOS 25以前、Windows、Linuxは対応済みと表示しない。証明書Private Key管理者=運用担当。Private Keyは運用担当のmacOS KeychainとOffline recovery copy以外へ保存せず、Repository、Control Server、配布物、Log、Audit、Summaryへ含めない。install=User scopeのみとし、Download、checksum・署名・notarization確認、AWOP所有のVersion付きDirectoryへの展開、current Versionの原子的切替、User LaunchAgent登録、TerminalからのPairingを同一手順で案内する。手動更新=同じページから新Versionを取得して検証後にRunner停止、Version付きDirectory展開、local state migration、current Version切替、PAUSED再起動。失敗時は旧Versionと旧stateを保持して安全停止し、自動Updateや無確認の上書きを行わない。uninstall=対象Runner停止後にUser LaunchAgent、AWOP配布物、AWOP所有local state、対象Runner Device Credentialを対象確認して削除する。Repository、通常Worktree、Git／AI CLI Credential、他Runnerの状態は削除しない。Server側Runner失効を確認できなければ利用可能状態にせずOwnerへ削除・失効を要求する。Runner Hostと同梱実行物はDeveloper ID Applicationで署名し、各VersionをApple notarizationへ提出して成功を確認し、取得物をGatekeeper検証可能にする。未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗は成功扱いにせずProduction RunnerをDISABLED／RELEASE_BLOCKERに保つ。Installer、DMG／PKG、Homebrew、GitHub Releases、自動Update、差分Update、System-wide daemon、root実行は初期Releaseに含めない。署名証明書取得・Import、Apple notarization送信、配布物Upload、実Keychain操作、LaunchAgent永続登録、実macOS試験、外部Service接続は本Decision反映では実行せず、後続Ticketで対象・送信Data・副作用を個別承認する。 | 運用担当 | Local Runner実装担当、Security担当 | implementation-tasks/13-decisions/tickets/AWOP-13-17-b06-runner-distribution-signing.md | requirements/13-decisions.md、requirements/05-local-runner.md 8.1・8.2・8.7、requirements/11-release-plan.md 19.1・19.2・19.3・19.4・19.5、requirements/12-acceptance-scenarios.md AC-17・20.1、docs/adr/0002-database-table-definitions.md、docs/adr/0003-local-runner-safety-boundary.md、AWOP-05-03-D0、AWOP-05-03-D3、AWOP-05-04、AWOP-05-04-C0、AWOP-05-10、AWOP-05-10-C0、AWOP-05-10-C1、AWOP-09-04、AWOP-09-04-C2、implementation-tasks/13-decisions/ACTION-MATRICES.md、implementation-tasks/13-decisions/QUALITY-DECISIONS.md、implementation-tasks/13-decisions/TRACEABILITY.md、AWOP-13-04 | sha256:df24e588fcb6c00af71e29cadf02ae6c722862b344fce4bd2d16b399afcd6b39 |
| B-07 | 1 | 2026-08-30T21:24:09Z | VPS=KAGOYA CLOUD VPS Ubuntu Server 24.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GB、初期費用無料、日額28円、月額上限770円の日額・月額契約。2 GB構成がAWOP-10-08のLoad・Soak・再起動・Backup容量試験で不合格ならB-04 Quotaを変更せず、同じKAGOYA CLOUD VPSの4 vCPU、4 GB memory、NVMe SSD 600 GB、日額63円、月額上限1,760円へ変更して再検証し、4 GB不合格または安全な変更不可ならB-07をOPENへ戻して再決定。Application、PostgreSQL、Artifact VolumeのData配置国=日本。契約直前に国内配置、価格、構成を確認し不一致なら契約しない。Production Domain=awop.app、Registrar=Porkbun LLC、1年登録。購入直前に登録可能、非Premium、初年度8.75 USD以下、更新・移管14.93 USD以下を再確認し不成立ならB-01とB-07をOPENへ戻して再決定。Domainは自動更新、Registrar Lock、2要素認証を有効にし、登録者Email・支払方法を更新可能にして更新日の60日前までに更新価格・支払方法を再確認し、RegistrarとAuthoritative DNSを固定結合せずAuthorization Codeを取得できる契約を維持。VPS外Backup先=Amazon S3 Standard、Asia Pacific (Tokyo)、ap-northeast-1。最初の50 TBまで保存0.025 USD／GB-month、PUT・COPY・POST・LIST 0.0047 USD／1,000 requests、GETその他0.0037 USD／10,000 requests。S3 Bucketは非公開、BackupはVPS外送信前にB-04の別鍵で暗号化し、同じ整合点のDB・Artifact・Checksum・削除記録を一世代で保存、直近3成功世代を保持し4世代目成功後だけ最古を削除し、失敗時は最終成功世代を削除しない。S3 Versioning、Object Lock、追加Replication、Glacier、複数Backendは初期構成へ追加しない。契約・支払・自動更新・月次請求確認・解約・移行の責任者=運用担当。専用Account、2要素認証、最小権限、Offline recovery情報を使う。VPS移行は最終Backup、Checksum、隔離環境の復元、DNS切替、旧VPS書込み停止、新VPS受入確認後だけ旧VPSを削除。Domain移管は登録状態、移管Lock、DNSSEC、Authorization Code、更新期限を確認。Backup先移行は暗号化済み3成功世代を新保存先へ移し復元成功後だけ旧Bucket・旧契約を削除。契約、Account作成、購入・移管、VPS・S3・DNS・TLS Resource作成、支払情報登録、Credential発行、Data Upload、削除、外部設定変更は本Decisionで実行せず、後続Ticketの対象・送信Data・費用・副作用に対する明示承認後に行う。Password、API Key、支払情報、個人情報、SecretはRepository、Ticket、Summary、Log、Auditへ保存しない。 | 運用担当 | Security担当、Product責任者 | implementation-tasks/13-decisions/tickets/AWOP-13-18-b07-external-resources.md | requirements/13-decisions.md、requirements/10-deployment-and-quality.md、requirements/11-release-plan.md、docs/adr/0002-database-table-definitions.md、implementation-tasks/10-deployment-and-quality/README.md、AWOP-09-08、AWOP-09-08-C0、AWOP-09-10、AWOP-09-10-C0、AWOP-09-10-C1、AWOP-10-01、AWOP-10-03、AWOP-10-03-C0、AWOP-10-03-C1、AWOP-10-08、AWOP-10-08-C1、AWOP-10-10、AWOP-10-11、implementation-tasks/13-decisions/ACTION-MATRICES.md、implementation-tasks/13-decisions/QUALITY-DECISIONS.md、implementation-tasks/13-decisions/TRACEABILITY.md、implementation-tasks/13-decisions/open-decisions.md、AWOP-13-18 | sha256:af87c44bc14c6cc2eb4769dc1491542faa000aa6f64e149fd6263ed2bb107b35 |
