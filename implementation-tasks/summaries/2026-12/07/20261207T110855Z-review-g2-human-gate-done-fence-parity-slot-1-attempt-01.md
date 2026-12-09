# review-g2-human-gate-done-fence-parity 実行Summary

- Task: review-g2-human-gate-done-fence-parity
- Worker: slot-1
- Attempt: 12a8050f-4782-4b58-bf24-7b3ee62ecd3f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T11:08:55.113Z

## 実行結果

静的照合の結果、Rust実装にはProject・Task・OPENを条件とする照会がありますが、指定範囲の現行Rust CI選択試験には、旧実DB試験の5アサーションとの一対一の対応を確認できませんでした。

## 変更Path

- なし

## 検証

- 指定された試験、実装、workflow、要件の読み取り: 静的に照合。契約に従いテスト、DB、Docker、外部接続は実行していない。CIの実行成功も確認していない。

## Findings

- 報告（未検証）: 根拠: requirements/04-workflow.md:238,251 は未解決Human GateがないことをImplementation DONEの条件とする。旧試験 tests/integration/awop-04-13-human-gate-done-fence.test.ts:71-84 は実DB上の述語を直接確認する。
- 報告（未検証）: 旧① Gateなし→false（旧試験:71）: browser_auth_http.rs:578-761 のCI選択対象の統合確認試験は最終的にDONEを確認するが、対象Gateが存在しないことや再計算された判定値をassertしていないため、同等性は未確認。
- 報告（未検証）: 旧② 同一Project・TaskのOPEN→true（旧試験:78）: browser_integration_confirm.rs:243-248 は該当行のEXISTSでStateConflictを返す。しかし指定されたRust試験では、当該OPEN Gateを置いて統合確認を拒否し、DONEにならないことを直接assertしていない。
- 報告（未検証）: 旧③ 同一Project・別Task→false（旧試験:79）: RustのSQLはtask_id=$2を含むが、CI選択試験で別TaskのOPEN Gateが対象Taskを妨げないことのassertは確認できない。
- 報告（未検証）: 旧④ 別Project・同一Task識別子→false（旧試験:80）: RustのSQLはproject_id=$1を含むが、そのProject条件を区別するCI選択済みassertは確認できない。対象外ProjectのGETが404となるbrowser_auth_http.rs:663付近の認可確認は、このDB述語の証明ではない。
- 報告（未検証）: 旧⑤ APPROVEDへ変更後→false（旧試験:81-84）: RustのSQLはstatus='OPEN'に限定するが、同じGateをAPPROVEDにした前後で統合確認の結果を比較するassertは確認できない。
- 報告（未検証）: CI選択: .github/workflows/task-workflow-continuity.yml:4-11,36-52 は旧試験を限定されたPRパスで実行する。.github/workflows/ci.yml:209-212 はignoredを含むbrowser_auth_httpのDB試験を選択する。browser_auth_http.rs:1831以降のGate一覧と:4459以降の決定操作は可視性・決定の試験であり、DONE fenceの代替証拠ではない。
- 報告（未検証）: 実装上の未確認: browser_integration_confirm.rs:243-248 は実DBのOPENを拒否する一方、:287-295 は保存済みnoUnresolvedHumanGateもDONE判定へ渡す。Gate解決後にこの保存値が更新される経路、および他のDONE経路やGate作成との競合は指定read scopeだけでは確認できない。別件のHuman Gate決定時の認可失効・決定競合とは区別する。

## Follow-up

- 既存check_integration_confirmationに、他のDONE条件を満たすfixtureで対象Gateなしの成功、同一Project・TaskのOPENによる409と状態・履歴・監査の不変、APPROVED後の成功を追加する。別Task・別ProjectのOPENも存在させ、それぞれ妨げないことを独立に確認する。別Projectで同一Task IDのfixtureがDB制約上作れない場合は、その制約を確認したうえで、述語を直接実DB検証できる最小の方法を別途設計する。
- Gate解決後の保存済みnoUnresolvedHumanGateの更新と他のDONE経路を、追加の明示的read scopeで確認する。
