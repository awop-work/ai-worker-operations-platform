# AWOP-12-08: 結果とEvidence Report

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：AC-01〜AC-22、20.1
- 依存：AWOP-12-03〜AWOP-12-07

## 第1フェーズの終了（2026-12-14）

第1リリース向けの報告書の更新を終了した。未実施の試験結果は `NOT_RUN` のまま保持する。第2リリースの公開可否は[AWOP-17-25-C7](../../17-phase-2/tickets/AWOP-17-25-C7.md)で別に判定する。

## 目的

Release Candidateごとの受け入れ結果とEvidence欠落を一つのReportで確認できるようにする。

## 対象

- [ ] AC別結果、実行日時、Build、Evidence Linkを集約する
- [ ] FAIL、ERROR、未実行、Evidence欠落を一覧化する

## 対象外

- 結果の自動補正

## 受け入れ条件

- [x] 不合格または未実行が一件でもあればGateを合格表示しない
- [ ] Reportから元Test結果を追跡できる

## 検証

- [x] 集計結果の照合
- [x] Evidence Link切れ確認

## 実装メモ

各Testが出力したEvidenceへの参照をまとめる。同じArtifactをReport用に複製しない。

## Coordinator先行割当（2026-10-03）

依存12-03〜06は正式TicketでDONE、12-07は横断受入未完了。未実施・Evidence欠落を表示するReportの準備は先行できるが、依存未完了やCandidate未確定をPASSにしない。既存DONE Ticketの実装・受入を取り消したり、試験を再Dispatchしたりしない。

- Group：`awop-release-readiness-20261003`
- 実行先：`spec`、Environment Profile：`none`
- Group Branch：`coordination/awop-10-32-runtime-audit-20261002`、Base：`2f9676caea05da37a86fd8d77de683d1321824dc`、統合先：`main`、担当：割当Worker
- Candidate／Runbook／Security記録とWrite Scopeは非重複。現在の他者差分は保持する。

既存`implementation-tasks/13-decisions/TRACEABILITY.md`のTest Case Registry、要件12・11、ADR-0007、12-03〜07の正式受入記録とSummary、`docs/dev/release-candidate.md`、`docs/dev/demo-rehearsal.md`を読み取り、AC別の結果・実行時Snapshot／日時・Build／Candidate・元Evidence・Cleanupの索引を作る。既存Registryの25 canonical IDを再利用し、別Identityや新しいJSON／Checker／Report Serviceを作らない。Ticketの表題AC範囲と後続AC-23のRegistry追加を区別して記載する。

12-03のRegistry Checker成功は製品横断ACの実行成功ではない。12-04〜06の過去成功は元Snapshotと日時を保持し、今回CandidateのPASSへ自動転記しない。候補記録は並行訂正中であり、最新文書が未確定ならその状態を記す。FAIL、ERROR、未実行、Evidence欠落、Cleanup未確認、実復元の延期を区別し、一件でも受入に必要な未確認があれば全体Gateを合格表示しない。

今回行うのは文書集約と参照・集計の照合だけ。Test再実行、Artifact複製、製品Source／DB／Registry／正式Ticket／Summary変更、外部接続、Commit／Push／Merge／Deployは行わない。秘密値・Raw Log・接続URL・ローカル絶対Pathを記載しない。12-07とCandidate全体の未確認が残るため`partial`で返す。

## Write Scope

- `archive/releases/acceptance-evidence-report.md`

## Coordinator回収・限定同期（2026-10-03）

attempt 1のpartial Reportと集約文書を確認して回収した。既存25 Registry IDと過去の受入記録を区別し、未実行／Evidence欠落をNOT ACCEPTEDに保つことを確認。並行中の入力変化に対して、次の文書同期だけを行う。

- Candidate記録のProtocol訂正を反映する。両Commitのtreeは同一であり、Source pin差だけを製品不整合・pin変更必須としない。残るBuild出力の由来・再現、設定、Artifact実体の未確認を記す。
- AWOP-12-07はRunner局所否定試験の先行着手でIN_PROGRESS。全体E2E未確認は維持する。
- AWOP-10-09-C0の新しい局所57 pass／0 fail／0 skipを補助Evidenceとして[最新Summary](../../summaries/tickets/10-deployment-and-quality/AWOP-10-09-C0/20261002T161107Z-worker-3-attempt-03.md)と正式Ticketへ関連付ける。Sourceは採用Control Plane Baseに一致するが、DB／復元／Multi-tenant E2EやRegistryのAC全条件を代替しない。実行UTC時刻は元Summaryの記録に従う。

Registry ID／Resultや過去の完了Ticketを変更せず、候補文書と現在の進捗への索引を同期する。今回もTest・Artifact生成・外部操作は不要。全体はpartialで返す。

同じ限定同期で、AWOP-12-07の局所Runner37 pass／0 fail／0 skipを[新しいSummary](../../summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261002T161951Z-worker-3-attempt-01.md)と正式Ticketへ関連付ける。採用Runner Sourceに一致し、C0と合計94件だが、注入Resolver／Transport等の局所結果であり、実環境Egress／Multi-tenant／Restore E2EやACの全面合格ではない。

## Coordinator確認（2026-10-03、attempt 2）

限定同期後のpartial Reportを回収した。Candidateの同一Protocol tree、12-07のIN_PROGRESS、局所94件と元SummaryのUTC時刻・参照を確認した。25 canonical Entryは元Registryと一致し、過去DONEは維持、同一Candidateの全体GateはNOT ACCEPTED。Build／横断E2E／実復元等のEvidenceが残るため全体はIN_PROGRESSのまま保持する。

## Coordinator補助Evidence追記（2026-10-03）

10-09-C0の修正前Integration14 pass／1 failと、Fixture Cleanup修正後の15 pass／0 fail／0 skipを履歴と現況に分けて集約した。69 Migrationの隔離DB適用・checksum一致とCleanup、変更Fileを含む型検査、修正後Fixture SHA-256はC0正式Ticketの最終局所確認へ関連付けた。Protocolの2回44 File一致とRunnerの2回135 File一致、3 ConsumerのProtocol生成物44 File同一もCandidate記録へ追記した。25 Registry EntryのNOT_RUN／NOT ACCEPTEDと実環境・横断受入の未確認は保持し、IN_PROGRESSを維持する。

## Coordinator補助Evidence追記（2026-10-03）

AWOP-12-07の追加局所DB確認を中央Evidence報告へ反映した。Project Scope 2件、Role変更1件、Artifact storage 19件の計22件成功。Fixture修正の履歴と最終Test内容のhash・型検査・隔離後始末はAWOP-12-07の正式最終記録を参照する。成功済みFileを繰り返さず、製品Source／Migrationの変更はない。

局所回帰を現Candidateの全面受入へ転記しない。旧Importで開始できない09-06は未実行。25 Registry EntryのNOT_RUN、実通信・招待受諾・Multi-tenant横断・実復元の未確認、10月9日後への復元延期を維持する。本TicketもIN_PROGRESSのまま、_acceptは実行していない。
