# control-effect-decision-inventory-20261116 実行Summary

- Task: control-effect-decision-inventory-20261116
- Worker: slot-1
- Attempt: 2cc98cac-f8a4-4bbb-b64d-37e5b6ec0c40
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T13:53:03.357Z

## 実行結果

指定された5ファイルについて、確認できた混合判定、評価順、副作用、維持条件を整理した。一部の長い処理は未精査のため、完全な候補一覧ではない。

## 変更Path

- なし

## 検証

- 未実行（検証結果の報告なし）

## Findings

- 報告（未検証）: 観察 — src/control-server/project-access/project-access-mutation-adapters.ts:102 の normalizedTask は、Project・Task ID、既知状態、対象状態、assignee、membership と role、requiredOperation の順に評価する。対象外の既知状態は assignee 等の検証前に null を返す。membership の照合は role が未指定の場合だけ行い、ACTIVE かつ leftAt が null の場合に role を読む。normalizeTasks は重複検出を assignee フィルタより先に行う。分離する場合も、この早期 return、検証順、例外と除外の区別を維持する必要がある。
- 報告（未検証）: 観察 — 同ファイル:399 の prismaProjectMemberRemovalTaskWaitingEventPort.publish は Task の存在・主体・IN_PROGRESS・version を検証した後、現在の Execution を読み、その主体・状態・ID を検証してから同一 transaction に束縛された WAITING 遷移を呼ぶ。Execution 不在は許容し、失敗は共通 invariant error に変換する。読み取り順、null の許容、expectedTaskVersion、transaction 内の失敗を維持する必要がある。同ファイル:491 の Browser access 検証は membership の主体確認後、LEFT または REVOKED と LEFT 時の日時を確認し、失敗時に例外を投げる。
- 報告（未検証）: 観察 — src/control-server/workflow/integration-confirmation-production-composition.ts:140 の snapshotReference と :201 の integrationCandidate は、主体の一致と証拠の状態・snapshot／repository／branch の対応を順に検証し、非該当は null で除外する。snapshot の省略された summary 主体には期待値を補い、candidate の PR 番号・URL は各々検証する。:293 の runnerStatus は Execution 不在、Binding 不在・非 ACTIVE、Runner OFFLINE を先に OFFLINE に畳み込む。これらの既定値、短絡順、除外結果を維持する必要がある。
- 報告（未検証）: 観察 — 同ファイル:310 の state reader は current generation、Project／IMPLEMENT Task、必要な artifact 数、WAITING 時の waiting reason・operator の順に確認し、その後 current generation の Execution と証拠を読む。最新の VERIFIED_IMPACT を一件選んで検証し、無効なら古いものへフォールバックせず null を返す。候補を作ってから Binding を読み、状態を返す。読取順、generation 絞り込み、最新証拠の扱い、null と候補除外の区別を維持する必要がある。
- 報告（未検証）: 観察 — 同ファイル:564 の appendReviewIntegrationObservation は関連行の並列読取後、snapshot・workflow・主体・contract・Task 状態・assignee・Execution／session／generation・repository の順に早期 return する。次に必要な各 Finalizer command と result の主体、状態、digest、target、commit 一致を確認し、未解決 Human Gate がない場合に限り completion facts の条件付き更新と outbox の replay／競合判定・追加を行う。判定を整理する際も、無操作 return と競合例外の区別、Gate より前に mutation しないこと、条件付き更新、outbox identity と transaction を維持する必要がある。
- 報告（未検証）: 観察 — 同ファイル:708 の request は Serializable transaction 内で Task の version／WAITING、Execution の Task・Runner・session・generation・状態を順に検証してから outbox に追加する。いずれも同じ stale error だが、version、主体、状態、世代は別の意味を持つ。検証と追加の同一 transaction、検証順と sequence の取得方法を維持する必要がある。
- 報告（未検証）: 観察 — src/control-server/persistence/map-change-set-apply-repository.ts:1256 の applyInTransaction は Change Set の主体・base version・状態、対象 Human Gate、current root と map version、integration の主体・証拠を順に確認し、その後 draft と impact を検証する。状態競合、version 競合、integration 必須のエラーは区別される。:629 の validateAndBaselineChangeSetImpacts は binding 不一致を該当承認がある場合に限り許容し、全 scoped impact の主体・version・phase・snapshot と integration evidence を確認してから VERIFIED を条件付きで BASELINE に更新する。承認の適用範囲、全件検証後の更新、エラー分類と transaction を維持する必要がある。
- 報告（未検証）: 観察 — 同ファイル:528 の verificationSnapshotMatches と :570 の integrationEvidenceMatches は主体、map version、証拠種別・source・状態と summary／digest の対応を短絡評価する。両者は単なるフィールド形式検証ではなく、永続化済み証拠と現在の操作を結び付ける判定である。false の後に呼出側が選ぶエラーと、評価順を維持する必要がある。
- 報告（未検証）: 観察 — src/control-server/conflict/conflict-decision.ts:203 の assertSnapshotShape は snapshot Project を先に検証し、その後 input の検証、input の Project／Task・hash、decision identity・references を照合する。Project 不一致だけは専用エラーを返す。:361 の integrity 版は通常検証後に input から identity を再計算し、複数の hash と ID を照合する。計算失敗の変換と再計算の位置を維持する必要がある。:239 の normalize は結果に応じた conflictingTaskIds の有無を検証する一方、evidence の型・空判定などは一つの入力形式の検証として扱える。
- 報告（未検証）: 観察 — src/control-server/persistence/remote-cancel-target-binding-repository.ts:267 の in-memory create は bindingId の一致、または同一 Project 内の operationId／Task・snapshot・repository 組合せの一致を順に調べ、同等 record は replay、それ以外は duplicate error とし、どれにも該当しない場合のみ保存する。:295 の read は Project を先に絞り、指定された各 ID を順に照合し、複数一致を invariant error とする。永続化版 create は serialization conflict のみ最大3回試行し、createdAt を試行間で固定する。重複範囲、replay、読み順、retry 条件を維持する必要がある。
- 報告（未検証）: 提案 — 候補は主体、状態、version、承認、証拠などを名前付きの判定単位として整理できる。ただし現時点では挙動変更やセキュリティ判定の緩和を提案しない。例外の種類、短絡、読取と mutation の順序、transaction を観測可能な契約として扱う。
- 報告（未検証）: 未精査 — map-change-set-apply-repository.ts の入力準備、draft 詳細、node／edge 計画と snapshot コピー、applyInTransaction 後半の全 mutation、および repository wrapper は網羅的に確認していない。project-access-mutation-adapters.ts の audit／revocation 補助部分も網羅的に確認していない。各ファイルの import 先の実装、正式要件・ADR・Ticket、DB・実行時挙動は指定 read scope 外であり未確認。

## Follow-up

- 完全な一覧には、未精査部分を同じ読み取り専用条件で追加確認する必要がある。
