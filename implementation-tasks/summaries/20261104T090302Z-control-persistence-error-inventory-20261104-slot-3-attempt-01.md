# control-persistence-error-inventory-20261104 実行Summary

- Task: control-persistence-error-inventory-20261104
- Worker: slot-3
- Attempt: 7c0a680c-2be7-4760-a2ba-e5de8cff4235
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T09:03:02.312Z

## 実行結果

読み取り専用で persistence のエラー識別を調査した。共有ファミリー40個と個別レジストリを確認し、代表的な生成元・消費側と安全境界を整理した。全ファミリーの本番消費側と変更前後の意味比較は未完了のため、網羅的な移行一覧とは扱えない。

## 変更Path

- なし

## 検証

- rg による定義、WeakSet、捕捉側、関連テスト、要件の検索: 共有ファミリー40定義・39ファイル、および個別の識別レジストリを確認。テストやDBは実行していない。
- git status --short、git diff --name-only、git show HEAD: 共有 helper は未追跡。共有ファミリーを使用する39ファイルはいずれも HEAD から変更されていた。Dashboard の HEAD には独自 prototype を持つ Error 実装があり、現在のファミリーはその変更後の形。全実装の差分意味比較は未完了。

## Findings

- 報告（未検証）: 観測: src/shared/error-family.ts は発行済み Error を WeakSet で識別する。persistence では defineErrorFamily が39ファイルに40定義あり、generation-fence.ts に2定義ある。コード文字列だけで識別すると、現在は拒否される同形の外部 Error も既知エラーとして扱うため、単純な guard の置換は動作を変え得る。
- 報告（未検証）: 観測: 個別 WeakSet は artifact-repository-errors.ts、runner-registration.ts、pairing-code-store.ts、worker-task-proposal-reservation.ts、worker-task-proposal-reservation-reconciliation-domain.ts、および command-outbox の4契約・repository にある。audit-event-store.ts にも再試行可能エラーの識別用 WeakSet がある。project-context.ts の WeakSet は認可済み ProjectContext の発行管理であり、エラーファミリーとして一括除去してはいけない。
- 報告（未検証）: 移行単位候補: dashboard-operation-read.ts の入力不正・Project scope 拒否・store unavailable・整合性違反と、workflow/dashboard-cancel-cleanup-read.ts:800 の既知エラー再送出を一緒に扱う。未知例外は別の unavailable Error に変換され、読み取り結果が存在しない場合は null を返す。認可拒否や整合性違反を一般的な欠損と混同しない。対応テストは tests/unit/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts と同名 integration test。
- 報告（未検証）: 移行単位候補: approved-public-projection.ts:42 と request/request-api.ts:411。入力不正は request API の入力不正に、その他の projection エラーは整合性違反に変換されるため、その区別と未知例外の扱いを維持する。
- 報告（未検証）: 移行単位候補: generation-fence.ts の2ファミリーと、conflict/conflict-decision-application.ts:1311、human-gate-decision-repository.ts:1078、map-change-set-apply-repository.ts:448、repository-ownership/repository-ownership-repository.ts:563 などの消費側。古い世代の拒否は通常の競合・欠損と区別し、mutation と同じ transaction 内の fence を維持する。requirements/12-acceptance-scenarios.md:225 は復元前の Result 等の拒否を要求する。
- 報告（未検証）: 移行単位候補: command-outbox の outbox、replay contract、replay repository、result repository と command-result-repository-support.ts:128。複数の識別子を通過・変換しており、result repository は Serializable transaction を使用する。重複要求の再利用、古い result の拒否、認可、transaction rollback を同じ単位で確認する。
- 報告（未検証）: 移行単位候補: pairing-code-store.ts:143 の登録拒否 sentinel、同ファイルのファミリー、および pairing-exchange.ts:323 以降。登録拒否や Serializable 競合による null と、設定不正・store 障害・不変条件違反は異なる。sentinel の throw は transaction 内の変更を巻き戻す役割を持ち得るため、戻り値化する場合も rollback の位置を維持する。
- 報告（未検証）: 移行単位候補: task-group-dashboard-display.ts:606 の optimistic retry sentinel と同ファイル:929、:992 の競合処理、および task-assignment/task-group-dashboard-display-producer.ts:354。P2002/P2034 と sentinel の処理、再試行上限、部分書込みの rollback を維持する。audit-event-store.ts:127 の P2034/SQLSTATE 40001 判定も独立した再試行境界として扱う。
- 報告（未検証）: 移行単位候補: human-gate decision／read／resubmission、map approval／apply、cancel、task contract／version／approval、membership／invite、provider permission、artifact、runner registration、worker reservation はそれぞれ関連 producer と消費側を同じ単位にする。これらの全消費側の追跡は未完了であり、安全な実装範囲として確定していない。
- 報告（未検証）: 高リスク: requirements/02-project-access.md:115 はクライアントの Project ID 単独を認可根拠としない。ProjectContext、権限失効、Runner binding の判定を汎用 Error 捕捉や正常結果への変換で隠さない。保存済みデータの不整合・store 障害は、期待される拒否や不在と分離する。

## Follow-up

- 次の小さな作業単位として dashboard-operation-read と dashboard-cancel-cleanup-read の producer／consumer をまとめて検討する。実装前に同形の偽エラーの扱い、code・name・message、既知エラーの伝播、未知例外の変換、Project scope 拒否を確認する。
- 実装後は対象 unit test と専用 Test DB を使う integration test、関連 typecheck・lint・git diff --check を実施する。現依頼では実行を禁止されているため未実施。
- 残るファミリーについて各消費側、HEADとの差分、必要な DB・競合・認可テストを追跡してから移行単位を確定する。HTTP route 層は指定 read scope 外のため確認していない。
