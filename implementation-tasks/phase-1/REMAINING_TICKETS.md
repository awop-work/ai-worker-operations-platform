# 第1フェーズの残作業（2026-10-07時点）

この一覧は当時の記録です。第1フェーズは[2026-12-14に未完了0件](./PHASE_1.md)で終了しました。引き継いだ作業の進捗は[第2フェーズのチケット](../PHASE_2.md)で確認してください。

2026-10-07の利用者確認に基づく残作業9件の記録。現在の状態は各正式チケットの本文を参照する。当時の調査で追加したTicketと修正候補を除き、親子・Gateを独立した実装件数として合算していない。

2026-10-03の利用者訂正により、09-21-C17〜C19、09-22-C3-R1、10-33、05-10-R6、09-21、09-22、09-22-C5の9件はすべて完了済み。正式Ticketと派生一覧をDONEへ同期し、残作業や再Dispatch候補から外した。以前の未完了・延期記録を現況として再掲しない。

## 当時の残作業（9件）

| Ticket | 正式状態 | 残る作業・閉じる条件 |
| --- | --- | --- |
| [AWOP-10-09-C0](../10-deployment-and-quality/tickets/AWOP-10-09-C0-security-recovery-regression.md) | IN_PROGRESS | 非DB57件成功。69 Migration適用・checksum一致。Fixture Cleanup修正後、Integration15成功・失敗/skip 0。実復旧・RPO/RTOは未確認。実Backup取得・復元演習は10/9終了後へ延期済み |
| [AWOP-10-09-C1](../10-deployment-and-quality/tickets/AWOP-10-09-C1-technical-runbook-repro.md) | TODO | C0の結果と技術Runbookを照合し、実装担当以外が実行・再現する |
| [AWOP-10-09](../10-deployment-and-quality/tickets/AWOP-10-09-security-recovery.md) | IN_PROGRESS | C0局所試験は回収済み。C0→C1の親受入と、本番RPO/RTO・復旧条件は未確認 |
| [AWOP-12-07](../12-acceptance-scenarios/tickets/AWOP-12-07-security-recovery.md) | IN_PROGRESS | 採用Runner Sourceの既存Secret/Egress37件成功。追加局所DB22件成功（Project Scope2・Role変更1・Artifact19）、失敗／skip 0。現Fixture契約への補足と型検査を確認。現RunnerのJournal／再接続拒否3件も成功。実通信・招待受諾・Project越境・Restore横断E2Eは未確認 |
| [AWOP-12-08](../12-acceptance-scenarios/tickets/AWOP-12-08-evidence-report.md) | IN_PROGRESS | 25 Registry Entryと過去受入の索引を準備。局所Evidenceと同一Candidateの全面受入を区別して集約済み |
| [AWOP-11-01](../11-release-plan/tickets/AWOP-11-01-release-candidate.md) | IN_PROGRESS | 4 Runtime Source・lockfile hash・Freeze条件を記録。69 Migrationの隔離DB適用・checksum一致。Protocolは2回44 File一致、Runnerは2回135 File一致。Webは2回Build成功、Next生成物に差あり。Control Plane compiled入口各2回と隔離Clientによる標準wrapper1回成功。旧出力復元・共有依存内容不変とManifest形式の訂正を確認済み。設定Version、配布実体照合と全体受入は未確認 |
| [AWOP-11-03](../11-release-plan/tickets/AWOP-11-03-release-runbooks.md) | IN_PROGRESS | 採用Sourceと現行CommandへRunbookを同期。実Staging/別端末の再現・初期解析・全工程時間は未確認 |
| [AWOP-11-04](../11-release-plan/tickets/AWOP-11-04-new-user-rehearsal.md) | IN_PROGRESS | 現行App/画面の演習手順と記録欄を準備済み。新規macOS利用者による実演習と測定は未実施 |
| [AWOP-11-06](../11-release-plan/tickets/AWOP-11-06-rerelease.md) | TODO | Freeze後の修正をRelease Blockerに限定し、新Candidateで関連AC/Rollback/Demoを再判定する |

## 完了状態の同期（2026-10-07）

利用者が以下10件は完了済みと明示確認したため、正式TicketをDONEへ同期し、残作業・再Dispatch候補から除外した。今回の変更は状態記録の訂正であり、新しい実装やテストを行ったという記録ではない。

- [AWOP-02-11](../02-project-access/tickets/AWOP-02-11-task-scoped-plan-revision.md)：DONE
- [AWOP-04-11-R1](../04-workflow/tickets/AWOP-04-11-R1-auto-integration-waiting-ingress.md)：DONE
- [AWOP-05-10-R63](../05-local-runner/tickets/AWOP-05-10-R63-cli-chat-intake-and-resume.md)：DONE
- [AWOP-05-10-R64](../05-local-runner/tickets/AWOP-05-10-R64-interactive-cli-chat.md)：DONE
- [AWOP-05-10-R67](../05-local-runner/tickets/AWOP-05-10-R67-approved-plan-runner-result.md)：DONE
- [AWOP-05-10-R77](../05-local-runner/tickets/AWOP-05-10-R77-retained-source-pr-delivery.md)：DONE
- [AWOP-05-10-R77-C](../05-local-runner/tickets/AWOP-05-10-R77-C-control-plane-pr-validation.md)：DONE
- [AWOP-05-10-R77-R](../05-local-runner/tickets/AWOP-05-10-R77-R-runner-pr-validation.md)：DONE
- [AWOP-09-19-C19-R5](../09-interface-and-artifacts/tickets/AWOP-09-19-C19-R5-proxy-reset-diagnosis.md)：DONE
- [AWOP-11-05](../11-release-plan/tickets/AWOP-11-05-demo-evidence.md)：DONE

以降の日付付き記録・集計は過去時点の履歴。現在の残作業は上記9件とする。

## 完了記録と確認範囲

- 09-24／C6／C7は仕様Commit `8bdf7b1ebf35e899513c553c1d7913aa5955b206`に保存されていた受入記録と実差分を照合してDONEを復元した。
- 今回訂正された9件は、既存の実装・検証・統合記録と利用者の「これらは全部終わっています」という明示的な完了確認を根拠としてDONEへ同期した。個別の新しい実行結果やCI runは作成していない。
- 完了記録の訂正・整理では、外部CI照会、製品変更、実CLI・Staging・DB試験、再Dispatch、Commit／Push／Merge／Deployは行っていない。
- 過去のattempt結果は変更せず、当時の実行履歴として保持する。
- 実Backup取得・復元演習は10月9日終了後の指定を維持する。

## 基準Branchと正式集計

2026-10-02に既存originからfetchし、main/developを更新した時点の記録。今回は外部接続やBranch更新を追加していない。

| Repository | main | develop | 整理時のCheckout |
| --- | --- | --- | --- |
| spec | `2f9676ca` | 存在しない | 作業Branch、mainと同HEAD |
| awop-control-plane | `0f4a38c9` | `a3de1ca8` | develop |
| awop-web | `02bb4762` | `ba687ac3` | develop |
| awop-runner | `76a2b60a` | 存在しない | main |
| awop-protocol | `8b77771b` | 存在しない | main |

既存ローカル差分と他者の文書変更を保持した。develop→main統合や存在しないdevelopの新設は行っていない。

調査追加分を除いた既存884 TicketはDONE 862、IN_PROGRESS 8、BACKLOG 2、TODO 2、CANCELED 10（READY／BLOCKED 0）。主要な残作業は上記10件（IN_PROGRESS 8、TODO 2）で、別途保留のBACKLOG 2件を分けて管理する。部分成果の回収だけでDONEへ変更しない。

## 2026-10-03の先行着手

利用者の「やれるところから進めてください」に基づき、既存Ticketを依存・Gate・非重複Scopeで確認して固定Workerへ割り当てた。Candidate記録、ProtocolとRunnerの局所Build各2回一致、Webの2回Build成功（Next生成物の差を記録）、Control Plane compiled入口各2回成功、Runbook同期、Control Plane57件とRunner37件の局所確認、Evidence集約と新規利用者Rehearsal準備を進めた。非DB局所94件はすべてpass、fail／skip 0。Fixture Cleanup修正後のIntegration15件もpass、fail／skip 0。実通信E2E、実Staging、新規macOS利用者、実Demo三回、実復元の未確認を成功へ変えない。

全体の次の入力は、非秘密設定Version、Runner配布実体の現在の保持先、承認されたTester／環境。専用Test DBの局所検証は安全判定と隔離Schemaで実施済み。外部操作は実行していない。実Backup／復元は10月9日後の指定を維持する。今回追加した調査Ticketは残作業・再Dispatchへ戻さない。

Ticket ID・状態・集計、主要10件と正式Ticketの対応、相対参照、`git diff --check`を確認する。

## PR引渡し（2026-10-03）

利用者のPush・PR作成依頼に基づき、確認済み差分を同じGroup Branchから各統合先へ引き渡した。調査報告・正式記録とRuntime局所検証を保存するPRであり、残10件の全体受入やRelease承認とは区別する。

| Repository | PR | 統合先 | 差分 |
| --- | --- | --- | --- |
| spec | [#241](https://github.com/awop-work/ai-worker-operations-platform/pull/241) | main | 調査報告、完了記録の復元、残作業整理、Candidate／Runbook／検証証跡とSummary |
| Control Plane | [#130](https://github.com/awop-work/awop-control-plane/pull/130) | develop | 3 Integration Fixture修正と検証文書。Head `08523b08cbdf454cf1c43417f3e17c9f8b8a85dc` |
| Web | [#35](https://github.com/awop-work/awop-web/pull/35) | develop | Build検証文書。Head `0d6749fea1a967d944418f1c6ad012270cf481b5` |
| Runner | [#47](https://github.com/awop-work/awop-runner/pull/47) | main | Build／Security／試験所有境界の文書。Head `5acfc1a80cfdcd19cb4c1e5289119207a0ef4db2` |
| Protocol | [#13](https://github.com/awop-work/awop-protocol/pull/13) | main | Build再現比較の文書。Head `5fdc0b1318a5371c3a01735d51401af1827ff891` |

作成直後の照会で5 PRともOPEN・MERGEABLE、Runtime 4 PRのCIはIN_PROGRESS、specはCheck未登録。これは当時の状態であり、CI成功とは記録しない。PR差分とHead・統合先を確認し、相対リンク・秘密情報／絶対Path・staged diffの検査を行った。生成next-env.d.ts、依存、Build出力、検証用JSONはCommitから除外してローカルに保持した。Merge・Deployは実行していない。残10件の状態と実復元の延期条件は維持する。
