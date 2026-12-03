# review-runner-setup-pair-dec02 実行Summary

- Task: review-runner-setup-pair-dec02
- Worker: slot-2
- Attempt: 8a87f4a5-e621-4394-afbe-c9a2a5fd5d56
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T13:39:27.427Z

## 実行結果

固定版の通常設定経路と主要分岐をソースで照合した。送信内容、応答の照合、保存後の保持と通知結果は概ね対応する。一方、保存直前のCredential再確認はRustにのみあり、失敗結果が変わり得る。実行経路全体と各入力境界の完全な同等性は未確認のため、全分岐の受入判定は保留する。実測は行わず、既存ソースと試験期待値のみを確認した。

## 変更Path

- なし

## 検証

- 固定版ソース確認: runner 84ab9b8 src/runtime/main.ts:1531、runner-repository-setup.ts:301、f25d5bc crates/awop-runner/src/main.rs:180,559、runtime/app.rs:174: 通常入口: 旧版とRustはいずれも --app-repository-setup からstdinを読み、incompleteは終了コード1、それ以外は0。Rustの通常入口は実SetupPortを構築できない場合UnavailableSetupに分岐する。ソース確認。
- 固定版ソース確認: 旧 runner-repository-setup.ts:122,196、Rust identity/repository_setup.rs:167,178: 入力・並行実行: 不正形式、確認不足、相対root、重複実行はINPUT_INVALID。旧 tests/unit/runner-repository-setup.test.ts:67,142に期待値あり。JSONとして到達可能な主要条件は対応。
- 固定版ソース確認: 旧 runner-repository-setup.ts:202、Rust identity/repository_setup.rs:213、runtime/app.rs:229: 登録・Credential: 未登録はNOT_REGISTERED、Credential取得不能はCREDENTIAL_UNAVAILABLE。旧試験:73。登録読込例外は旧shellのcatchとRustのrunでINPUT_INVALID。
- 固定版ソース確認: 旧 runner-repository-setup.ts:213,226、Rust identity/repository_setup.rs:228,231、runtime/app.rs:235: CATALOG送信: 登録状態確認後、Bearer認証付きPOST /api/runner/v1/repository-bindingsにactionとrunnerIdを送る。旧試験:47。Rust通常アダプターはredirect拒否、設定timeoutを使用。
- 固定版ソース確認: 旧 runner-repository-setup.ts:222、Rust runtime/app.rs:258、identity/repository_setup.rs:236: 通信失敗: 通信例外または5xxはSERVER_UNAVAILABLE、200以外のその他はSERVER_REJECTED、JSON不正はRESPONSE_INVALID。旧試験:122,167。登録変更はREGISTRATION_CHANGED。
- 固定版ソース確認: 旧 runner-repository-setup.ts:138,228、Rust identity/repository_setup.rs:92,250: CATALOG応答: 不正候補・重複ID・件数超過はRESPONSE_INVALID、正常応答はcatalogを返す。旧試験:167,183,233。Rustは固定DTOのdecodeも要求するため、各境界の完全な受理集合は未確認。
- 固定版ソース確認: 旧 runner-repository-setup.ts:232、Rust identity/repository_setup.rs:259: 選択: catalogに対象がなければSERVER_REJECTED、ローカルGit選択検査が失敗すればidentity codeを返しAUTHORIZEを送らない。旧試験:83。両版の各Git検査の詳細同等性は未確認。
- 固定版ソース確認: 旧 runner-repository-setup.ts:238、Rust identity/repository_setup.rs:275: AUTHORIZE送信: 登録状態を再確認しaction、runnerId、projectId、repositoryIdを送る。localRootはHTTP本文に含めない。旧試験:47。通信エラーの分類はCATALOGと同じ。
- 固定版ソース確認: 旧 runner-repository-setup.ts:240、Rust identity/repository_setup.rs:297: 認可応答: 形状不正はINPUT_INVALID、runner・owner・project・repository・remote・branchの不一致はRESPONSE_INVALID、無効なbinding/statusはLOCAL_REPOSITORY_IDENTITY_BINDING_INVALID。旧試験:99,328。詳細なバリデータの全受理集合は未確認。
- 固定版ソース確認: 旧 runner-repository-setup.ts:256,260、Rust identity/repository_setup.rs:316,360,382: 保存前: 登録状態とGitを再検査し、登録変更はREGISTRATION_CHANGED、保存失敗はLOCAL_SAVE_FAILED。旧試験:122,142,352。Rustは加えて保存直前にCredentialを再取得し、失敗時CREDENTIAL_UNAVAILABLEを返す。
- 固定版ソース確認: 旧 runner-repository-setup.ts:277、Rust identity/repository_setup.rs:385: 保存後・同意記録失敗: 保存済み設定を保持しcompleted/SAVED_RETRY_REQUIRED。登録変更も同じ結果。旧試験:297,307。
- 固定版ソース確認: 旧 runner-repository-setup.ts:284、Rust identity/repository_setup.rs:388: 保存後・通知失敗: 保存と同意を保持しcompleted/NOTIFICATION_PENDING。旧試験:270。通知前の登録変更も同結果。
- 固定版ソース確認: 旧 runner-repository-setup.ts:291、Rust identity/repository_setup.rs:391: 通知成功: COMPLETE_SETUPにrunnerId、projectId、repositoryId、repositoryRunnerBindingIdを渡し、手動停止ならMANUALLY_PAUSED、それ以外はCHECKING。旧試験:47,284。
- 固定版ソース確認: control-plane 26d9455 src/control-server/runner-transport/runner-repository-setup.ts:16,65、81a55d6 crates/awop-control-plane/src/runner_repository_setup.rs:92,196,241: Control Plane入力: CATALOGはaction/runnerId、AUTHORIZEはaction/runnerId/projectId/repositoryId。両版ともDevice認証と所有者の権限を確認し、通常設定ではCATALOG後にAUTHORIZEを処理する。TASK_READ_CONTEXTは別の読取フロー。
- 固定版ソース確認: control-plane旧 runner-repository-setup.ts:80,108,121、Rust runner_repository_setup_read.rs:10、runner_repository_setup.rs:126,189: Control Plane応答: CATALOGはprojects配下にprojectId/displayName/repositories、各repositoryにrepositoryId/displayName/normalizedRemote/baseBranch。AUTHORIZEはbindingとrepository(projectId/repositoryId/normalizedRemote/baseBranch/status)。ACTIVEかつdisabledでないrepositoryを扱う。
- 固定版ソース確認: control-plane旧 runner-repository-setup.ts:68,143,156、Rust runner_repository_setup.rs:55,196,241: Control Plane失敗・競合: Rustは認証401、不正400、権限403、不在404、競合409、利用不能503。両版ともSerializableで、競合の自動再試行はTASK_READ_CONTEXTに限定され、AUTHORIZEを無条件に再実行しない。旧HTTP層の実際のstatus対応は指定読取範囲外のため未確認。

## Findings

- 報告（未検証）: 観測: Rustの保存直前のCredential再確認は旧版にない追加分岐。途中でCredentialが消えた場合、旧版は保存を進め得るが、RustはCREDENTIAL_UNAVAILABLEで保存を止める。これはソース上の差であり、要件違反かどうかは判定していない。
- 報告（未検証）: 観測: Rustの通常呼出元はSetupPortを使い、requestでCredentialと登録状態を再取得する。したがってモックPortだけの結果から製品経路のエラー分類を確定できない。
- 報告（未検証）: 制約: 固定版のソースと旧試験期待値を確認したが、Rust側の対応試験の網羅性、旧・RustのGit identityとbinding validatorの全境界、およびControl Plane旧HTTP応答層は照合しきれていない。実測・テスト実行はしていない。

## Follow-up

- 全分岐の受入判定には、指定範囲内の旧・Rust identityおよびbinding validatorの各エラー境界と既存Rust試験を追加照合する。
- Control Plane旧HTTP statusまで確定する場合は、該当HTTPルートを読取範囲に追加する。
