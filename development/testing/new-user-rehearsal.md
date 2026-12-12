# 新規macOS利用者 Rehearsal

本書は、AWOPを初めて使う人が招待から最初のTask結果確認までを一人で進められるか確認するための手順と記録用紙である。演習専用の製品導線は追加しない。既存のWeb画面と配布物を使い、実施者は画面の案内に従う。

対応要件：[公開ベータ計画 19.5](../../requirements/11-release-plan.md#195-feature-freezeとrelease-readiness)。Runner導入の前提：[Local Runner 8](../../requirements/05-local-runner.md#8-local-runner)。Candidate固定記録：[Release Candidate](../../archive/releases/release-candidate.md)。

## 実施前の開始条件

Coordinatorと演習責任者が次をすべて確定し、実施者へ説明しておく。空欄、`未確認`、`暫定`が残る場合は招待送信や製品操作を始めず、未実施として記録する。

| 確認項目 | 記入 |
| --- | --- |
| Rehearsal ID／実施予定日 |  |
| Release Candidate IDと状態（固定済みであること） |  |
| 対象4 RuntimeのCommit識別（Candidate記録と照合済み） |  |
| 配布物のVersion／種別（DMG） |  |
| 配布物SHA-256（配布元表示と取得実体の一致を確認） |  |
| 署名・notarization確認結果 |  |
| 対応macOS／CPU（Candidateおよび配布物と一致） |  |
| 承認済みTester識別（レポートには匿名IDのみ） |  |
| 専用Project識別／招待Role |  |
| 専用Repository識別／基準Branch |  |
| 接続先の承認済み環境ラベル（URL値は記録しない） |  |
| 既存Runner／Taskの隔離と再利用可否 |  |
| 証跡の承認済み保存先とアクセス担当 |  |
| Cleanup対象・担当・期限・手順 |  |
| AI CLI利用条件とテストTaskの承認 |  |

実施対象は専用Project、専用Repositoryと基準Branch、専用の新規macOS User Accountに限る。Projectへの招待権限、Taskを用意する担当、Cleanup担当を事前に割り当てる。User Accountは演習のためだけに作成し、既存個人アカウントを使わない。メールアドレス、氏名、招待URL、Pairing Code、Server URL、SessionやCredentialの値を本書・Evidence・画面共有・録画・スクリーンショットへ残さない。

Candidate記録 `RC-2026-10-03-A` は暫定選定である。現在の記録では4 Runtimeの再現BuildとArtifact、配布物実体のchecksum・署名・notarizationが未確認である。R7の受入記録は0.1.7 DMGの情報を示すが、この演習対象の実体確認の代わりにはならない。Candidateが固定され、対応環境と0.1.7 DMGの実体・checksum・署名・notarization・接続先が照合済みになるまで演習を開始しない。旧ZIPの案内や配布入口を代用しない。

## 実施手順

実施者には本書の手順だけを渡し、開発担当者は口頭で操作を案内しない。安全上停止が必要な場合を除き、観察者は画面を操作しない。各Stepの開始・終了時刻と結果を記録する。詰まったときは、認証情報やRaw Logを採取せず、画面に表示された非機密の状態・理由を短く記録する。

### 1. 招待、Login、メール確認、Project参加

1. 承認済みのAWOP入口を開き、Project担当から届いた招待を確認する。
2. 画面の案内に従ってLoginする。アカウント確認メールが求められた場合は、本人が受信箱で確認し、表示された手順を完了する。
3. 招待画面へ戻り、招待を受け入れて専用Projectへ参加する。
4. Project名と自分の参加状態が画面上で確認できることを確かめる。

招待が届かない、確認が完了しない、権限が不足する、対象Projectを特定できない場合は停止する。招待の再送や設定変更はProject担当に依頼し、依頼内容と待ち時間のみ記録する。画面に認証値や招待情報が出ている間は記録撮影をしない。

### 2. Runner Appの導入と本人登録

1. AWOPのRunner設定・CLI利用手順ページを開き、表示された対応環境、Version、checksum、署名・notarization確認方法を開始条件と照合する。
2. Version付きDMGを取得し、画面と配布物のchecksumが開始条件の値と一致することを確認する。差異、確認不能、未対応環境なら開かず停止する。
3. DMGを開き、`AWOP Runner.app`を`Applications`へドラッグし、ApplicationsからAppを起動する。Node.jsの事前導入やTerminalでのinstall／register入力はしない。
4. ログイン済みのAWOP Webで自分のPairing Codeを表示し、Appの`Server URL`と`Pairing code`へ画面の値を入力して`Install and connect`を選ぶ。Codeは有効時間内に一度だけ使い、Evidenceへ書き写さない。
5. Appが登録・導入の結果を表示し、Runnerの接続状態をWebで確認できることを確かめる。

Pairing CodeやServer URLが表示された画面を共有・撮影しない。入力ミスや期限切れがあればWebから本人用の新しいCodeを発行して再試行し、旧Codeは再使用しない。HTTP接続を求められる、証明書の警告が出る、または画面表示が本書と異なる場合は回避操作をせず停止して報告する。

### 3. ProjectのRepository BindingとAVAILABLE切替

1. Webの現在利用者メニューから専用Projectを選び、Projectの設定画面を開く。
2. 承認済みRepositoryと基準Branchを追加または選択し、画面に表示される対象が開始条件と一致することを確かめる。
3. Project設定で登録済みRunnerが対象Projectへ接続済みであることを確認する。画面にMap初期解析やRepositoryアクセスなどの未完了条件が示された場合は、その解除案内に従い、対象Repositoryと権限を確認する。
4. 自分のRunnerが接続済みで、次のTask実行に問題がないことを確認できたら、Webから状態を`AVAILABLE`へ切り替える。
5. Runner状態が`利用可能`と表示され、選んだRepository／基準Branchが対象ProjectにBindingされていることを確認する。

想定外のRepository、Branch、Projectが表示された場合、接続が`OFFLINE`／`PAUSED`のままの場合、利用可能にできない理由が不明な場合はTaskを開始せず記録する。別Repositoryへのアクセス許可、Credentialの入力、状態の強制変更はしない。

### 4. Taskを受け取り、Codexで実行し、結果を確認

1. 演習責任者が事前に用意した専用Project内のテストTaskが、本人に割り当てられ、開始可能と表示されていることをWebで確認する。Taskの目的とRepository／Branchが演習用の範囲に一致することを確認する。
2. 画面に示された通常のTask受領手順に従い、Codex CLIでTaskを受け取る。新しいAIアカウントや外部接続を設定せず、承認された既存Codex環境だけを使う。
3. Codexが示すTask内容、対象Repository、変更目的を確認して実行する。Taskの範囲外の情報を渡さず、CredentialやSecret候補を貼り付けない。判断が必要な場合は画面の確認手順に従う。
4. 実行完了後、Codex側の完了結果とWebのTask Detailを照合し、Task状態、結果、利用者向けの検証情報が更新されたことを確認する。
5. 変更内容と表示結果が一致しない、結果がWebに反映されない、範囲外の操作を求められた場合は完了扱いにせず停止する。

Commit、Push、Draft PRなどはテストTaskとProject設定で明示的に承認されている場合だけ実施する。成功のために認証境界や検証を迂回しない。Codexの未加工Session出力、Diff、Terminal出力、Raw LogはEvidenceへ含めない。

## 記録用紙

未実施の値は空欄のままにするか`NOT_RUN`とし、推測した所要時間や成功結果を記入しない。失敗箇所は画面名／Step番号、非機密の表示状態または理由、停止判断だけを記録する。メール、氏名、個人情報、Project／Repositoryの内部ID、URL、Pairing Code、Token、Cookie、Credential、環境変数値、絶対Path、Raw Log、画面キャプチャは記録しない。

| Step | 状態（PASS／FAIL／NOT_RUN） | 開始時刻 | 終了時刻 | 失敗箇所・非機密の画面状態 | 口頭補助（内容・有無） |
| --- | --- | --- | --- | --- | --- |
| 1 招待・Login・メール確認・参加 | NOT_RUN |  |  |  |  |
| 2 DMG導入・Runner登録 | NOT_RUN |  |  |  |  |
| 3 Binding・AVAILABLE | NOT_RUN |  |  |  |  |
| 4 Task・Codex・結果確認 | NOT_RUN |  |  |  |  |
| 全体 | NOT_RUN |  |  |  |  |

| 実施メタデータ | 記入 |
| --- | --- |
| 匿名Tester ID |  |
| macOS／CPU適合結果（値はCandidateと照合し、必要最小限のみ） |  |
| Candidate／DMG識別と照合結果（値は開始条件の範囲内） |  |
| 口頭補助なしで完了したか | NOT_RUN |
| 所要時間（招待からTask結果確認まで） | 未計測 |
| 停止・失敗箇所と解除手順／Runbook追記先 |  |
| 修正が必要な箇所と担当者 |  |
| Cleanup完了結果（担当・時刻・対象区分のみ） | NOT_RUN |
| Evidence保存先の記録ID（個人情報・秘密値を含めない） |  |

## 修正後の再実施

失敗箇所に対する文書または製品修正を確定し、同じ開始条件を再確認してから新しいRehearsal IDで最初から実施する。再実施前の結果と混ぜず、初回と再実施の所要時間、失敗箇所、口頭補助の有無を別々に残す。修正前後の証跡へ秘密情報や個人情報を追加しない。

## 現在の実施状態

手順と記録欄の準備のみ完了。実User Accountでの招待、外部Login／メール、Runner登録・install・Keychain、Repository操作、Codex接続、Task実行、時間測定、修正後の再実施、Cleanupは未実施である。Candidate／配布物／接続先の固定と承認済みTester・専用Project・Repository・保存先・Cleanup計画の確認後、演習責任者が本書の手順を実行する。
