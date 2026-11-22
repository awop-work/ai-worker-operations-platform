# test-audit-control-plane-batch-067 実行Summary

- Task: test-audit-control-plane-batch-067
- Worker: slot-3
- Attempt: 472b7256-90f1-4c61-829d-02d0abba0a04
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:58:46.186Z

## 実行結果

静的監査: 2ファイル、test宣言17件・登録される実行ケース17件。分類はA 17、B/C/D/E/F/U各0。Aは各テストに重要な異なる観測があるという判断であり、リポジトリ全体に完全な重複がないことの証明ではない。テスト実行・ファイル変更・外部接続は行っていない。指定ベースライン926772ffe2e8b13644de942190671860012db6c7からの差分は検証していない。

## 変更Path

- なし

## 検証

- 静的調査（対象2ファイル、CI workflow、package.json、TypeScript設定、compiled test runner、関連要件・integration test）: 宣言と内部ループを確認。テストやコマンドの実行は契約により行っていない。Git HEADとベースラインの一致も未検証。

## Findings

- 報告（未検証）: 実行条件と価値は別軸で重なり得る。CIはPRまたは手動起動で通常checkを実行し、RUN_DATABASE_INTEGRATION=0でnpm run checkを呼ぶ（.github/workflows/ci.yml:3、33-39、package.json:51-53）。tsconfig.control-plane-tests.json:69,147が対象をコンパイルし、scripts/quality/run-compiled-tests.ts:44-60,81-85,119-125がcompiled testを収集・実行する。database-gate-test-paths.ts:126-153の除外はintegrationパスのみなので両unitファイルは除外対象外。実際のCI実行・成功は未確認。
- 報告（未検証）: tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:324 A — OPEN項目ありで保存拒否・Request不変、解決後DRAFT保存とRequest状態・版・current readを検証。エラー形状・type guardも含む。requirements/03-request-contract.md:92,98-105のフローに関連。DB版tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts:363はSupervisor入口・拒否のみで、同一境界と全観測ではない。
- 報告（未検証）: tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:372 A — submit後returnでDraft RETURNED・版増分、Request CLARIFYING、currentから除外を観測。正常系だけで実DBの原子性や失敗時rollbackは証明しない。
- 報告（未検証）: tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:406 A — Request遷移後の旧版saveを直接repositoryで拒否し、Draft未作成を確認。状態衝突とstaleの両エラーを許すため正確なエラー選択は未検証。
- 報告（未検証）: tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:517 A — Draft insert失敗注入後にRequest状態・versionとDraft未作成を確認。transactionはテスト内メモリ実装（同ファイル:267-281）なので実DB rollback保証ではない。
- 報告（未検証）: tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:540 A — transaction-bound saveが拒否されたとき外側の先行updatedAt変更まで戻ることをメモリtransactionで確認。実DB transactionの証明ではない。
- 報告（未検証）: tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:564 A — Supervisor dispatch後の結果で、(CONTRACT_DRAFT, version 2, operation-non-clarifying)と(CLARIFYING, version 2, operation-stale-request)を順に試し、stale拒否、Draftなし、Request状態・版不変を確認。ループは単一test本体内の2反復であり2件の登録ではない。実DB版tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts:414も類似するが、前者のnon-CLARIFYING入力は旧version 1、後者はversion 2で、同一入力境界ではない。
- 報告（未検証）: tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:595 A — requestVersion欠落のDRAFT dispatchはINPUT_INVALID、proposal result構築も同コードでthrowする2境界を確認。
- 報告（未検証）: tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:656 A — 不完全なproposalをrepositoryがINPUT_INVALIDで拒否しDraftを保存しない。
- 報告（未検証）: tests/unit/awop-03-05-d0-contract-version-store.test.ts:112 A — scopeとforbiddenScope衝突をappendで拒否し、error内容・cause不在、project lock/root/version未作成を確認。
- 報告（未検証）: tests/unit/awop-03-05-d0-contract-version-store.test.ts:127 A — 同じscope衝突を別入口のtask contract repository.createで拒否し、注入transaction未開始を確認。:112はstore.appendなので入口が異なる。
- 報告（未検証）: tests/unit/awop-03-05-d0-contract-version-store.test.ts:148 A — 新rootと初回versionの内容・digest・関連repository・凍結された戻り値・記録件数を確認。project lock呼出回数も確認するが実ロックはfake。
- 報告（未検証）: tests/unit/awop-03-05-d0-contract-version-store.test.ts:149 A — 新内容appendでversion 1と2を作り、元の内容・digestが変わらないことを確認。requirements/03-request-contract.md:191のimmutable versionに対応。実DB版tests/integration/awop-03-05-d0-contract-version-store.test.ts:319-350は類似するが、全戻り値やfake境界は同一でなく、実行はDB opt-inに依存するためBと断定しない。
- 報告（未検証）: tests/unit/awop-03-05-d0-contract-version-store.test.ts:150 A — 最新versionがpendingとして選択され、その最新版承認後は古い未承認版にフォールバックせずnullを返す。rootIdおよびrequestIdの入口も使用。
- 報告（未検証）: tests/unit/awop-03-05-d0-contract-version-store.test.ts:151 A — 不正なcaller digest拒否・version未作成とimmutable update/delete拒否を検証。operation配列はupdateとdeleteの2反復だが登録testは1件。
- 報告（未検証）: tests/unit/awop-03-05-d0-contract-version-store.test.ts:152 A — 保存済みdigest改変後のreadがINVARIANT_VIOLATIONを返し、エラーメッセージがversion IDを含まないことを確認。
- 報告（未検証）: tests/unit/awop-03-05-d0-contract-version-store.test.ts:153 A — transaction-bound factoryのappend成功、version 1、lock呼出を確認。fake transactionにネスト用$transactionがなく、ネスト要求なら成功しないが、実DBのtransaction分離や並行性は検証しない。
- 報告（未検証）: tests/unit/awop-03-05-d0-contract-version-store.test.ts:155 A — repositoryAssessmentsの保存・read復元・digest反映と、保存値改ざん後のinvariant拒否を確認。
- 報告（未検証）: B/Eの認定には同一入力境界・観測結果・故障を検出する安定代替が必要だが、上記の類似integrationは境界・観測・実行条件に差があり、完全な代替と認定しない。D/Fも実行不能・無意味なassertionまたは互換性を考慮した廃止経路の証拠がない。各Aは実際に検証する範囲を示し、見出しだけから実DB保証を推定していない。

## Follow-up

- なし
