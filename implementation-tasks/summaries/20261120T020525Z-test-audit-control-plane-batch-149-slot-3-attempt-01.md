# test-audit-control-plane-batch-149 実行Summary

- Task: test-audit-control-plane-batch-149
- Worker: slot-3
- Attempt: b4deb6cd-8917-4f3d-830a-0dacedab3ac5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:05:25.411Z

## 実行結果

静的調査: テスト宣言15件、登録されるruntimeテスト15件。主分類は A 12件、D 3件、B/C/E/F/U 0件。ループはいずれもテスト本体内であり、追加のテスト登録ではない。Dの3件は検出価値のある公開投影テストでもあり、実行状態と価値は重複する。テスト実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象3ファイル、CI workflow、package.json、関連 tsconfig・compiled test runner・要求仕様: 完了。15宣言と15 runtime登録を確認。実行時ループの値は各項に記載。テスト・ビルド・外部接続は未実行。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:33-39 は npm run check、package.json:51-53 は build:repository:compiled と test:run:regular、scripts/quality/run-compiled-tests.ts:44-60,71-125 は dist のコンパイル済み .test.js を探索して実行する。tsconfig.control-plane-tests.json:69 は直下の awop-*.test.ts を含み、対象のC8ファイル2件を含む。database-gate-test-paths.ts:11-13,126-151 の除外は integration パスに限る。成功したビルドと清潔な成果物を前提とした静的な経路分析であり、CI実行結果の確認ではない。
- 報告（未検証）: D 3件の根拠: tests/unit/awop-09-21-c6-d0/conflict-projection.test.ts はネストされた unit テストだが、tsconfig.control-plane-tests.json:38-161 に該当する unit 再帰globはなく、tsconfig.repository-remaining.json:33-105 と tsconfig.repository-maintenance.json:28-37 にも含まれない。名前による直接参照も検索で見つからず、通常CIのコンパイル・探索対象外。過去のdist残存物や別途手動実行は排除できない。以下の D は削除推奨ではなく、いずれも価値面では A 相当。
- 報告（未検証）: tests/unit/awop-09-21-c6-d0/conflict-projection.test.ts:75 — D（価値 A）: Requester競合の judgmentTarget 全フィールド、approver、existing evidence の mapVersionId、raw reason 非露出を検証。公開投影の異なる複数保証を含む。
- 報告（未検証）: tests/unit/awop-09-21-c6-d0/conflict-projection.test.ts:101 — D（価値 A）: nullの割当から推測せず、明示的 PROJECT_ADMIN role と escalation recommendation を投影する。
- 報告（未検証）: tests/unit/awop-09-21-c6-d0/conflict-projection.test.ts:125 — D（価値 A）: 未保存の recommendation/impact/role を補完せず、不正な basis を null で拒否し、別gate種に recommendation を漏らさない。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts:175 — A: 同じ確定結果の再送で同一 evidence ID、duplicate false→true、1行と RUNNER/INTEGRATION 種別を確認。RUNNINGとSTARTINGを本体内で各1回試す。ロックキー・SQL形状の細部も併記されるが、主価値は冪等性。mockは実DBの競合安全性を証明しない。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts:205 — A: WAITING の未確定結果を返し、evidence行を作らない。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts:226 — A: INVALIDATED execution の確定結果を汎用エラーで拒否し、書込みしない。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts:235 — A: 同じevidence IDが異なるexecutionに属する場合、衝突を拒否し追加書込みしない。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts:246 — A: create後に hostile getter を持つ例外が発生した場合、汎用エラーと transactionRunner への異常伝播を確認。行のrollbackはテスト側mockが手動で実施するため、実DB原子性の証明ではない。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts:270 — A: transaction-bound APIを使い独立transactionを開かず、owner失敗時の伝播、成功時の1行および再送duplicateを確認。rollback自体はowner mockによる復元であり、実DB保証ではない。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts:93 — A: snapshot digestが legacy contentIdentifier または runnerDigest の双方で、受理された digest を evidenceの3箇所に保持しJSON再解析できること、改ざんfilesとrepository不一致の拒否を確認。2 digest は本体内反復で1登録。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts:110 — A: 内容不一致をWAITINGかつ未確定のままとし、untrusted messageを決まった安全な説明に変換する。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts:132 — A: 対応7 reason codes の順序と保持、および各messageがuntrusted入力そのままでないことを確認。messageの完全な安全性や各文言の正確さは検証しない。コードは INPUT_INVALID、REPOSITORY_MISMATCH、BASE_BRANCH_UNREACHABLE、TARGET_NOT_INTEGRATED、CONTENT_MISMATCH、REVERTED、REMOTE_STATE_UNKNOWN（いずれも MANUAL_INTEGRATION_ 接頭辞）。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts:149 — A: __proto__、constructor、toString、valueOf を理由コードとして拒否し、入力エラーコードと reasons.code field を検証。4値は本体内反復で1登録。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts:161 — A: CONFIRMED と integrationConfirmed=false の不整合をUNCONFIRMEDコードで拒否する。
- 報告（未検証）: tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts:173 — A: 手動COMMIT指定時、server-owned request portに1回送り、repositoryIdとWAITINGを確認。認可、queue永続化、全targetフィールドはこのmockテストだけでは保証しない。
- 報告（未検証）: 仕様根拠: requirements/04-workflow.md:216-228 は Runner 照合結果を Integration Evidence として保存し、不一致ならWAITING、手動PR/Commitだけでは統合確定しないことを規定。requirements/09-interface-and-artifacts.md:54-59,75 は競合理由と Integration Confirmation の表示上の区別を規定。
- 報告（未検証）: 重複判定: 同ファイル runner-result:110 と :132 は CONTENT_MISMATCH のmessage検査が部分重複するが、:110 は正確な文言と未確定状態、:132 は全7コードの保持を検証するため、テスト全体として B としない。B/Eに必要な同一境界・観測結果・faultの代替は確認できず、安易な削除を推奨しない。
- 報告（未検証）: 基準コミット 926772ffe2e8b13644de942190671860012db6c7 は依頼側提示値。git status の会話冒頭スナップショットは短縮 926772f と一致するが、独立したHEAD・差分の実測は行っていない。後続変更の証拠は調査中には見つかっていない。

## Follow-up

- なし
