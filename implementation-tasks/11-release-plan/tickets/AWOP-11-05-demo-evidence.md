# AWOP-11-05: Demo三回連続とEvidence

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：AC-02、Release Readiness
- 依存：AWOP-12、AWOP-11-02

実Demoの具体的な実行依存：別担当のAWOP-09-21-C11（先行C3／C10）。Codex CLIを通常Runnerへ実接続する既存Ticketであり、本Ticketで重複実装しない。

## 目的

同じRelease CandidateでDemoが三回連続成功することをEvidence付きで確認する。

## 対象

- [ ] 各回の初期状態をAWOP-11-02で再生成する
- [ ] RequestからRemote統合、Map更新、DONEまで実行する
- [ ] Build、環境、開始時刻、結果、Evidenceを保存する

## 対象外

- 途中失敗を成功回数へ含めること
- 異なるBuildを混ぜること

## 受け入れ条件

- [ ] 三回が同一Release Candidateで連続成功する
- [ ] 失敗時は連続回数を0へ戻す
- [ ] 各回のTask、Commit、Map Versionを追跡できる

## 検証

- [ ] Demo実行三回
- [ ] Evidence完全性確認
- [ ] 途中失敗後のCount Reset確認

## 実装メモ

領域12のEvidence出力を再利用する。Demo用に同じ証跡を重複保存しない。

## Coordinator先行割当（2026-09-29）

AWOP-11-02の局所Reset入力と受入済みAWOP-12-03のTest Registryを固定契約として、実Demo前に記録手順だけを準備する。各回のRelease Candidate／Build、開始時刻、Reset結果、Task／Commit／Map Version、RequestからDONEまでの結果と既存Evidence参照を一箇所で照合できるようにする。途中失敗・異なるBuild・Evidence欠落を連続成功へ数えず、次回を0から始める手順を明記する。3回の実実行、AWOP Project／GitHub／Stagingの操作、Release Candidateの合格判定はこの割当に含めない。実Demoの受入はAWOP-11-02と必要な製品経路が成立した後に行い、本Ticketは`IN_PROGRESS`のまま維持する。

## 既存準備段階のWrite Scope（回収済み）

- `docs/dev/demo-rehearsal.md`

## 継続割当（2026-10-01）

利用者は今回のDemoのAI CLIとしてCodex CLIを指定した。Claude Code対応の追加や両Adapterの同時検証は今回の開始条件へ加えない。

Group：`awop-release-demo-20261001`、仕様Branch：`coordination/awop-release-demo-20261001`、Base：`aa85d7dd`、統合先：`main`、担当：割当Worker。Execution Repository：`spec`、Environment Profile：`none`。AWOP-11-03とはWrite Scopeが非重複。

まず実Demoの開始を止める具体的な不足を現行Sourceで確認する。通常Runnerの `service` のTask受領、初期解析用Provider／Repository Binding、安全なOS境界への接続、固定Demo Sourceと再生成Commandの入口を読み取りでたどり、未実装と設定不足を分ける。Runner main `06a67e7`のVM試験Fixtureが製品Capabilityに接続されているか、Control Plane main `0f4a38c`のHTTP開発起動ではRunnerが利用不可になる条件も照合する。現行developも読み取り参照できるが、未受入の別担当AWOP-09-21差分を今回の成立根拠へ流用しない。

Write Scope内の記録手順に、実在する入口と開始前の確認順、判明した不足とSource／正式Ticketの参照を簡潔に反映する。既存の受入済みTestは再実行しない。局所Fixtureを実Demo3回として記録しない。設定値・Credential・Raw Logを読まない。実Runner／VM／AI CLIの起動、DB変更、GitHub／SSH／外部接続、製品Sourceの修正は禁止し、必要な製品修正の最小Scopeと根拠をReportへ返す。正式Ticket／Summaryの更新はCoordinatorが行う。

既存のEvidenceやTest Registryを複製しない。必要な結果欄と元Evidenceへの参照だけを持つ。

## Coordinator回収（2026-09-29、attempt 1）

Workerは`docs/dev/demo-rehearsal.md`に、各回のReset、固定Release Candidate／Build、UTC開始時刻、Request／Task、統合Commit、Map Version、結果と既存Evidence参照を記す手順を追加した。Reportと新規Fileを照合し、参照先のTest Registry IDとMarkdownの差分Checkを確認して`_collect`した。失敗、Evidence欠落、Build不一致時は連続回数を0へ戻す。実Demoは未実施であり、3回連続成功と元Evidenceの完全性は未確認。Ticketは`IN_PROGRESS`を維持する。

実行開始の前提として、AWOP-11-02の実Project／Repository Binding／初期解析とCleanup、通常Runnerの一般Task受領、同一Release Candidateを確認する。Web PR #19とControl Plane PR #117のRepository登録は現時点でOpenであり、StagingのRelease Candidateへの反映をまだ確認していない。局所Fixtureの2回Resetや手順書の作成をDemo成功回数へ含めない。

## Coordinator PR統合確認（2026-09-29）

Web PR #19とControl Plane PR #117は`develop`へMerge済みで、各CIも成功した。Repository登録の実Staging反映とAWOP-11-02の受入は未確認のため、三回連続Demoはまだ開始していない。通常Runnerの一般Task受領Gateも残る。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Staging配置確認（2026-09-29）

WebとControl Planeの自動Staging Deployは両方成功した。配置ManifestのRelease IDはAWOP-11-02に記録した。実Projectの初期化、通常Runnerの一般Task受領、固定Release CandidateでのRequest→DONEは未実行であり、三回連続成功数は0のまま。

現行StagingのWebは後続PR #20のReleaseへ更新済み。現行のWeb／Control Plane Release IDとHealthの照合はAWOP-11-02に記録した。三回の計測を始める前に、この組み合わせを同一Release Candidateとして固定し、Project初期化と通常Runner経路を実際に確認する。

## Coordinator実Demo開始判定（2026-09-30）

AWOP-11-02の製品画面確認では、GitHubログイン後の既存Project本文がデータ取得エラーを表示し、Demo Projectの作成と初期解析へ進めていない。通常Runnerの一般Task受領も未確認。したがって本TicketのDemo実行は未開始、連続成功数は0。局所FixtureのResetとStaging Serviceの`active`を成功回数へ算入しない。Ticketは`IN_PROGRESS`を維持する。

その後、AWOP-11-02で試験専用Projectを作成できたが、認証済みのProject Dashboard／Members／Settings APIがHTTP 503となり、Repository登録と初期解析へ進めていない。実Demoの連続成功数は引き続き0。

## Coordinator局所準備と実行Gate（2026-09-30）

AWOP-11-02親とC0／C1／R1は`DONE`。固定Demo Sourceの実Git解析から隔離DBの認証済み初期解析とMap Version 0→1、別端末での二回の初期Data再生成を確認した。Control Planeの読取503修正は通常PR #119（`develop`宛て、通常CheckとCritical database gates成功）にあり、現行Stagingへはまだ配置されていない。仕様側の受入記録は通常PR #223（`main`宛て）。Stagingの認証済みProject読取・Repository登録・初期解析は、#119のMergeと自動配置後に確認する。Demo成功回数は0のまま。

通常Runnerの`service`起動Reportは`taskReceipt: DISABLED`／`production-wire-unavailable`を返す。受入済みAWOP-05-11は試験専用Transportまでであり、ADR 0003が要求する一般Task用OS・Credential・egress・ResourceのRelease Gateを解除していない。試験専用VM経路を本TicketのRequest→DONE成功へ算入しない。三回計測の前に、通常Runnerの安全な一般Task受領と同一Release Candidateを確認する。現在は正式Demoを開始していない。

## Coordinator配置後確認（2026-09-30）

利用者からAWOP-11-02修正のStaging配置完了通知を受けた。Control Plane PR #119はMerge済み（Merge Commit `e672b13ce1af21423930dd890fbf1ccdba10567c`）。[Control Plane Deploy 36665718558](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/36665718558)と[Web Deploy 36665726601](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/36665726601)は成功し、配置とEvidence Uploadの成功を確認した。配置ManifestのSource照合と認証済み画面の確認はまだ完了していない。

Chromeの既存AWOPタブを再読み込みするとBasic認証の入力画面になった。認証値は取得せず、運用者へ直接入力を依頼した。認証後に既存のDemo Projectを使ってDashboard／Settings／Members読取とRepository登録の導線を確認する。未実施の初期解析や三回Demoを成功として記録しない。

運用者の認証後、既存testと合成Demo ProjectのDashboardが正常表示された。Demo ProjectのSettings／Membersも正常に取得でき、以前の503表示は解消した。管理者1人、Repository未登録、自動Commit／Push／Draft PRは全てOFF。Mapはルートv0、確定版なしの初期状態だった。初期分析の開始条件・実行環境は取得不可表示で、初期解析を実行したとは扱わない。Repository登録とAutomation設定の保存は対象を明示して運用者へ許可を求めた。

利用者の明示許可後、既存Demo Projectに`awop-work/awop-demo`／基準Branch `main`を登録し、自動Commit／Push／Draft PRを全てONにした。再読み込み後も3項目ONとRepository稼働中表示を確認した。GitHubへのPushやPR作成は実行していない。

登録後のMap画面はRepositoryと基準Branch、管理者を取得できたが、初期分析はDISABLEDで実行環境の選択肢がない。未選択とRepository／基準Branch利用不可の表示があり、AI Providerも未確認。Web SourceはRunnerリスト0件でも「実行環境の情報を取得できません」と表示するため、この表示だけでRunner API通信エラーとは断定しない。次に必要なのはDemo RepositoryにBindingされた利用可能な通常Runnerであり、初期解析とRequest→DONE三回は未実施、成功数0を維持する。

## Coordinator回収と開始条件照合（2026-10-01、attempt 2）

WorkerのcompletedはSource調査と記録手順の更新を示し、実Demoの完了を意味しない。Report、Runner main `06a67e7`、Control Plane main `0f4a38c`と受入済みPR #119 Merge `e672b13c`を照合した。Demo作成Scriptはmainにないが、#119／developには存在するため追加実装の不足とは扱わず、採用Release Candidateと専用DB条件の確認に訂正した。通常Runnerの安全なTask受領と、指定されたCodex CLIの製品接続は別担当AWOP-09-21-C11の先行成果が必要。同Ticketと依存C3／C10は正式記録でBACKLOGであり、未受入Sourceや試験専用VMを実Demo成功へ流用しない。三回Demoは未実施、成功数0。記録手順の参照と差分検査は成功した。

## 最新mainとの照合（2026-10-01、まとめPR準備）

別担当のAWOP-09-21-C11は最新mainの正式TicketでDONE。前回の先行成果待ちBlockerは解消し、IN_PROGRESSへ戻す。実Demo三回は未実施、連続成功数0を維持。Runnerの稼働状態、採用Release Candidate、実接続は次のDemo実施時に確認する。このPR準備では実Demoを実行していない。

## 継続割当：採用SourceへのDemo開始条件同期（2026-10-03）

Groupは`awop-release-readiness-20261003`、Group Branchは`coordination/awop-10-32-runtime-audit-20261002`を継続。実行先`spec`、Profile`none`、Base`2f9676caea05da37a86fd8d77de683d1321824dc`、統合先`main`、担当は割当Worker。11-01の中央Candidate文書、12-07のControl Plane確認と非重複。

`docs/dev/demo-rehearsal.md`と`docs/dev/demo-project-reset.md`の旧Source／不足条件を、採用Control Plane `a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d`、Web `ba687ac34183f3ae50e49812d87b310f250660bc`、Runner `76a2b60a1378b9c225dc18ad8c7cf145401ac126`、Protocol `8b77771b9c94705b1474b14031d312f0714b24e6`の読み取りへ同期する。DONEのC11と09-21／09-22を未完了扱いにせず、古いmainでのTask受領DISABLEDや旧PR待ちを現在のSource不足へ転記しない。

Demo再生成、通常Runner起動、Codex接続、Repository Binding／Provider、Request→DONE、Map更新、Project／Artifact削除・保持の現在の入口を読む。既存Commandと必要な非秘密入力項目、実環境で確認するGate、外部変更が発生する操作を具体化する。過去の一般Task無効化・Project削除未提供が採用Sourceで変わっていれば、古い調査を履歴へ限定する。Sourceにある入口を実行済みと扱わず、三回連続成功数0とNOT_RUNを維持する。

新しいTest／Script／製品機能は作らない。Build／既存受入Test、Demo Project作成、DB／VM／実Runner／Codex製品起動、GitHub／SSH／外部API／サービス接続、設定値・Credential・Raw Log読取、Commit／Push／Merge／Deployは禁止。署名済み配布物の実体、実環境・利用者、Remote操作許可が必要なら対象・操作・副作用を記すが、承認済みと推測しない。現在の作業Branchと他者差分を保持し、文書だけを更新してpartialで返す。

## Write Scope

- `docs/dev/demo-rehearsal.md`
- `docs/dev/demo-project-reset.md`

## Coordinator回収（2026-10-03、attempt 1）

[attempt 1 Summary](../../summaries/tickets/11-release-plan/AWOP-11-05/20261003T012231Z-worker-3-attempt-01.md)と2文書の差分を確認して回収した。採用4 Source、隔離ローカルDB限定のDemo作成CLI、現行Project削除導線、Remote／Artifact cleanupの境界を同期した。C11とR11のDONEは維持する。Runnerの引数なし起動の無効化Reportとinstalled serviceの境界構成を区別し、実環境での通常Task受領・Codex認証・Binding・Provider等を開始条件とする。Source読み取りは実配布物／実接続のEvidenceではない。実Demoは未実施、連続成功数0、各回NOT_RUN、IN_PROGRESSを維持する。

## 利用者による完了確認（2026-10-07）

利用者の「残る対象は指定9件で、その他は完了済み」という明示確認を根拠に、正式状態をDONEへ同期した。過去の実装・検証・attempt記録は当時の履歴として保持する。今回、新しい実装・テスト・受入Evidenceを作成したものではない。残作業・再Dispatch候補から除外する。
