# validation-error-migration-design-20261103 実行Summary

- Task: validation-error-migration-design-20261103
- Worker: slot-1
- Attempt: ed16ee1f-a71d-4112-9a10-584d9214528f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T11:16:21.466Z

## 実行結果

両契約と宣言された範囲内の直接利用箇所を調査し、明示的な検証結果への移行案を作成した。対象範囲外の利用箇所と、過去の隔離スナップショットの再現手順を確認できないため、完全な影響範囲と実行可能な検証コマンド一式は確定していない。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 on the identified source and focused test files: 完了。主要ソースの現在値は findings に記載。Validation Result のハッシュは契約指定値と一致。
- tests: 未実行。タスク契約で禁止されている。

## Findings

- 報告（未検証）: 観測: requirements/04-workflow.md:150 では Verifier が機械的な合否を判定し、156–160 では検証対象、Task Contract、Validation の結び付きと変更後の再検証を要求している。今回、新たな製品契約は提案しない。
- 報告（未検証）: 観測: src/control-server/workflow/validation-command/validation-command-contract.ts:436 の validateValidationCommand とその parse/create/Contract 別名は正規化値を返し、失敗時は Error family を投げる。computeValidationCommandPayloadDigest は再検証し、isValidationCommand は例外を真偽値に変換する。閉じたレコード、データプロパティ、配列、Protocol の Task Contract、identity、requirements を現在の順序で検証している。
- 報告（未検証）: 観測: src/control-server/workflow/validation-result/validation-result-contract.ts:322 の validateValidationResult とその parse/create/Contract 別名も同様。command の失敗は COMMAND_INVALID/command に変換し、sameContractVersion の失敗は trace mismatch に至る。result version、識別子、trace、entries、summary、duration、gate の順序が理由の優先順位を決める。isValidationResult と gate 判定関数も公開されている。
- 報告（未検証）: 観測: validation-result-acceptance/validation-result-acceptance-input.ts:286 の parseValidationResultAcceptanceInput は Result Error の code を RESULT_INVALID の causeCode に渡し、指定 Command の失敗は COMMAND_INVALID と Error 名に変換する。同じ catch 内の project scope と command mismatch は Acceptance Error として再送出されるため、移行時に誤って COMMAND_INVALID にまとめてはならない。
- 報告（未検証）: 観測: task-workflow-production-input.ts:84 の taskWorkflowValidationCommand、task-workflow-production.ts:30 の acceptTaskWorkflowValidationResult と同ファイルの後続結果処理、task-workflow-production-continuation.ts:77 の appendStage と :347 の continueTaskWorkflowInTransaction は契約の値または例外を直接利用する。continuation の workflowStep は cause を付けた既存の工程エラーを投げる。runner-transport/task-transport.ts:712 は command 検証失敗を null にし、:317 の failureDiagnostic は安全な own data descriptor と許可リストから code を分類する。Acceptance の causeCode がそのまま Transport の診断 causeCode に出るとは限らない。
- 報告（未検証）: 観測: evaluator-input/evaluator-input-contract.ts:840 は Result の失敗を EVALUATOR_INPUT_VALIDATION_RESULT_INVALID に、verification-snapshot/verification-snapshot-binding-contract.ts:615 は VALIDATION_INVALID に変換し、PASS でない場合は別の NOT_PASSING にする。これらの catch 境界は呼び出し結果に合わせて維持する必要がある。
- 報告（未検証）: 提案: まず Command と Result の内部検証をそれぞれ discriminated union {ok:true,value} / {ok:false,code,field?} にする。各 helper と呼び出し箇所で失敗を明示的に早期返却し、コードとフィールドは既存の定数と有限の field 型のみから生成する。getter、Proxy の ownKeys/getOwnPropertyDescriptor/getPrototypeOf、配列アクセス、JSON.stringify、Protocol parser が投げる予期せぬ例外には既存と同じ局所的な fail-closed 変換を残す。fail を投げる擬似的な制御フローや、Error の形・identity による判定は使わない。
- 報告（未検証）: 提案: Command の Task Contract 検証は protocol/runner-api/task-contract-schema.ts:661 の validateTaskContractResult を使い、失敗を既存 CONTRACT_INVALID/taskContractVersion に写像する。Result は Command outcome の失敗を既存 COMMAND_INVALID/command に写像し、sameContractVersion では false とする。正規化、freeze、digest の canonical JSON と先行する検証順を保持する。
- 報告（未検証）: 提案: 各公開 alias、digest、predicate と全直接利用側を一括で更新する。Acceptance は Result outcome の code を既存 causeCode に渡し、Command 失敗時の既存 cause 名を固定の安全な値として保持する。scope/mismatch 検査は Command outcome の分岐後に置く。Evaluator と Snapshot は上記の既存分類を維持し、Workflow と Transport は同じ失敗境界で rollback、null、公開エラー分類を維持する。Error factory、custom class、identity registry は追加しない。外部境界に従来どおり例外が必要なら、その境界で通常の Error を直接構築する方式を検討するが、公開互換性と対象範囲外の利用者の確認が先に必要。
- 報告（未検証）: 提案: focused tests では複数同時不正による最初の理由、field の安全な固定値、getter/Proxy の例外、Command 内 Task Contract 不正、Acceptance の Result cause と Command 名、scope/mismatch、Workflow の rollback、Transport の許可リストと公開分類を確認する。通常値、canonical digest、凍結結果、alias、gate の既存期待も維持する。
- 報告（未検証）: 検証戦略: 過去 report 52d5694f-ae17-419a-9550-f69ca780c916 は、レビュー済みローカル Protocol dist を用いた隔離スナップショットで npm run typecheck:web:run、./node_modules/.bin/tsc -p tsconfig.validation-focused.json、および JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test dist/control-plane-tests/tests/unit/awop-04-06-d0-validation-command-contract.test.js dist/control-plane-tests/tests/unit/awop-04-06-d1-validation-result-gate.test.js dist/control-plane-tests/tests/unit/awop-04-06-d2-verifier-integration.test.js の成功を報告している。将来は同一スナップショットと alias 変換の再現性・ハッシュを確認し、まず型検査と3件の focused test、次に変更した Workflow/Transport の局所テスト、最後に diff check をまとめて実行する。スナップショットの所在、focused tsconfig、alias 変換の正確なコマンドは提示された Summary に記載されておらず、今回の読取範囲から確定できない。
- 報告（未検証）: 現在の SHA-256: validation-command/validation-command-contract.ts 87a8c5f094b79427f54da98dd3307ee58dbd554a4a98727c0a3e61dde5900bfa; validation-result/validation-result-contract.ts d4d9bd61beed8fff703b6aa9253b140cd3157715974eaff874c60806868656b0; validation-result-acceptance/validation-result-acceptance-input.ts e038997bdd75a3737677fc8184b2f62461ecf0818e89ddaee6f821730843183e; validation-result-acceptance/validation-result-acceptance-contract.ts d7961643ab0788e2c07b23ad80a2ab4841a8f50dbcb234e0acfd48dce111ef6a; validation-result-acceptance/validation-result-acceptance.ts e3da2cfa77d69f51c3499f4d242eb55687f3366220ad59984fdb6629260bba69。
- 報告（未検証）: 現在の SHA-256: task-workflow-production-input.ts 709bdf08a2e76f0ca8c8136e697214538c0411fbb25072d1104acaecfe6f21d2; task-workflow-production.ts 1e487820c74ab43db3d80ee02378124d1e290cd43b00c34c1cc8a84fe409a48b; task-workflow-production-continuation.ts 46a652ecd410eb176b80480c4bc0f99f642355e2d21103438c75c43d01cabdcc; evaluator-input/evaluator-input-contract.ts 50b25c34eeca8683bf309d6a1685af96a35e44fcadb827675519c1b3d17e9f99; verification-snapshot/verification-snapshot-binding-contract.ts 746da4552b9d514b4609dc1360c6b6c4ec58cadd7141934490603d8fb74e72a3; runner-transport/task-transport.ts e076ea7aa999a77703c55faf1fb582713ad77b08b4ce0260fed74879df1bb0b9; Protocol runner-api/task-contract-schema.ts 2b975c39d74bbc83f62472e96533e356075967f9ac77643b6ea200c2f8551628.
- 報告（未検証）: 現在の focused test SHA-256: tests/unit/awop-04-06-d0-validation-command-contract.test.ts 1755b83c985c0461c04c7290f05bc6e2e44a18f6ba0a66effe00c1e0783132db; tests/unit/awop-04-06-d1-validation-result-gate.test.ts f99312d3373b001536d7821b3d6339cc8c3d461c3a967681fb03929fd7207ccc; tests/unit/awop-04-06-d2-verifier-integration.test.ts a8e111fa7427f8b771bea335779f67e24d883bcf84dbb80b0e912161a9c8b994。

## Follow-up

- 実装前に control-plane の workflow・runner-transport 以外の import 利用者、公開エラー境界、package.json と関連設定を読取対象に追加し、公開 alias の互換性と安全な検証コマンドを確定する。
- 過去の隔離スナップショットの場所または再現手順、focused tsconfig と alias 変換コマンドを提供する。
