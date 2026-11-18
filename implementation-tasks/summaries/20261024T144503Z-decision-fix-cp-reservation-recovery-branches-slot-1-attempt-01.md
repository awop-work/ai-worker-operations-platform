# decision-fix-cp-reservation-recovery-branches 実行Summary

- Task: decision-fix-cp-reservation-recovery-branches
- Worker: slot-1
- Attempt: 7f1a5af1-721a-4e8b-99cc-072b2cf4e792
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-24T14:45:03.960Z

## 実行結果

指定の2節だけを削除し、既存R7公開テストを拡張しました。削除前後とも16件成功、失敗・skipは0件。本番・テストのstrictコンパイル、変更箇所lint、diff checkも成功しました。引用された前回Report／Ledgerは読取Scope内で見つからず、全文の来歴確認だけ未完了です。

## 変更Path

- src/control-server/persistence/worker-task-proposal-reservation-reconciliation-domain.ts
- src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts
- tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts

## 検証

- node node_modules/typescript/bin/tsc -p tsconfig.json --noEmit --incremental false: 削除前後ともexit 0。所有する本番targetのstrict検査成功。
- node node_modules/typescript/bin/tsc -p tsconfig.control-plane-tests.json --outDir [local path omitted] exit 0。削除前ソース＋拡張R7を所有するstrict test targetでコンパイル。
- node node_modules/typescript/bin/tsc -p tsconfig.control-plane-tests.json --outDir [local path omitted] exit 0。削除後ソース＋同じ拡張R7をコンパイル。既存alias変換を両buildへ適用し、各2821箇所を変換。
- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test --test-reporter=tap [local path omitted] exit 0。12 top-level＋4状態subtest、16 pass／0 fail／0 skip。
- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test --test-reporter=tap [local path omitted] exit 0。16 pass／0 fail／0 skip。
- node node_modules/eslint/bin/eslint.js src/control-server/persistence/worker-task-proposal-reservation-reconciliation-domain.ts src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts: exit 0。0 errors、既存の未使用import readAlias／RecordValueに2 warnings。指定された変更制約に従い保持。
- git diff --check: exit 0。最終確認成功。
- node [local path omitted] exit 0。exact2guard逆変換が元のSHA-256と一致。元テスト全行の順序保持と、既存dirty 213パスの保持を検証。

## Findings

- 報告（未検証）: F2: 相関証拠のない有効Task IDはtaskExists=trueでもHANDOFF_UNCONFIRMED。Task ID不在は先行TASK_MISSING。BLOCKED／FENCED、pending、IN_DOUBT、taskId=null、Task追加なしを両ソースで確認。
- 報告（未検証）: F3: 4状態それぞれで7種類の無効理由をINPUT拒否し、transaction／updateManyは0回、行は不変。有効理由ではRESERVEDだけが1回のversion-0 CASでIN_DOUBT/version 1へ更新。他3状態は無書込みで返却。未知状態は理由getterを読む前にmapperが拒否。
- 報告（未検証）: Production SHA-256: domain b24530fdd7eade2973382e1c76db9ed0f2070200c28f35c8b2648595affbe50a → 3e0000291315d33b35096ca0c7f6c2e6bdd6e70a5f014a291f960b5d9af7db0d; reconciliation 96c03a9e0ca65574144df91382f6ae533f3c2918e9658d6ac3619916b89865d5 → 979f151f624ae66bd047143176dbc90efec6df69bfa28f80733079f884f96495。両inverse hashは各originalと一致し、削除2節以外の全バイトが不変。
- 報告（未検証）: Unit SHA-256: a5d9cc1713e1cef42d641c9871b88edded7398a0a68a4c7bca1b82740abb0642 → 14f3497ce88eeea0dfcc28222452a353ca90994bc3f934da74c8c1cf7c8e21d0。全ファイル確認済み。行数はdomain 802→792、reconciliation 1047→1045、unit 485→592。既存fixtureを共有するため分割なし。不要コード確認は指定2節に限定し、F1／F4は変更していない。
- 報告（未検証）: Owned tmp awop-cp-recovery-7f1a5af1-FJxizf/ledger.jsonに元ソース、hash／inverse、全コマンド、TAP、件数、skip、レビュー、tmp一覧を保持。初回tmp証拠tool型検査はTS5112で失敗し、--ignoreConfig付きstrict検査で成功。初回/tmp経由alias CLIは実行入口が動かず、[local path omitted]
- 報告（未検証）: 引用元 attempts/e4f1d402-c9fc-4eb9-b068-8ab7164eb682/report.json と decision-review-cp-persistence-micro-15-ledger.json は許可されたScope内で未発見。契約からの参照はLedgerに保持したが、内容の再読・全文来歴確認は未実施。
- 報告（未検証）: DB・network・install・service接続・環境／credential調査・Git変更操作・委譲は未実施。専用R7DB concurrent／CAS／rollbackおよびfinalControlPlaneは未実行であり、unit成功やskipで代替していない。

## Follow-up

- Host側で引用された前回Report／Ledgerの全文来歴を照合・保持してください。
- 統合側で専用R7DB concurrent／CAS／rollbackとfinalControlPlane（npm run checkおよび必要CI Gate）を実施してください。
