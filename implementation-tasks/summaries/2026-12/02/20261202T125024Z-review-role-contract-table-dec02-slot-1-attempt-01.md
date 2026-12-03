# review-role-contract-table-dec02 実行Summary

- Task: review-role-contract-table-dec02
- Worker: slot-1
- Attempt: ddaae2a7-2fd1-42a2-b637-795ae69884ac
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:50:24.284Z

## 実行結果

固定版 26d9455 と 81a55d6 をソース上で照合した。初期の3役割・9操作の値と通常の固定権限経路は対応する。旧契約にある独立した行・行列パーサと安全性判定は、Rustの同一インターフェースとしては移植されていない。HTTP再計測は行っていない。

## 変更Path

- なし

## 検証

- git show / git grep at 26d9455 and 81a55d6: 指定版の実装を読み取り専用で照合。実行テスト・HTTP再計測は未実施。

## Findings

- 報告（未検証）: 【初期生成・対応】旧 role-permissions-contract.ts:10-14, 28-38, 57-92 の3役割と9操作に対し、Rust crates/awop-control-plane/src/browser_roles.rs:22-59, 82-91 は同じ集合と値を持つ。ADMINは全9操作、MEMBERは管理3操作以外の6操作、VIEWERはPROJECT_VIEWとTASK_VIEWの2操作を許可する。browser_project_create.rs:103-128 は同一トランザクションで3役割×9操作を保存し、作成者を有効なADMINにする。
- 報告（未検証）: 【読取・対応範囲】Rust browser_roles.rs:95-124, 159-184 は対象Project・有効Membership・操作の保存行と非負版を確認し、許可自体は固定表で判断する。成功時はenabled=trueと行の版を返す。旧通常GETも roles/route-implementation.ts:170-208 で認可結果を同じ形に返す。これは任意の保存行を単独で検証する旧パーサとの等価性を意味しない。
- 報告（未検証）: 【管理者4条件・独立機能との差】旧 role-permissions-contract.ts:42-47, 362-377 は完全な行列のADMINについてPROJECT_VIEW、PROJECT_SETTINGS_MANAGE、MEMBERSHIP_MANAGE、ROLE_PERMISSION_MANAGEの4つを検査する。Rust browser_roles.rs:82-91 はADMINの9操作を固定で許可するため、通常の固定表では4条件を満たすが、任意の行列を受け取って安全床を判定する対応関数ではない。
- 報告（未検証）: 【0管理者・対応範囲】旧 role-permissions-contract.ts:215-225, 406-432 の独立評価は非負安全整数の人数を検証し、0なら行列更新を副作用なしで拒否する。Rust browser_member_removal.rs:319-326, 361-403 は実際の削除・降格・離脱で有効ADMIN数を数え、最後のADMINを失う操作を拒否する。任意の人数と行列を受け取る独立評価ではなく、既に0人の状態に対する一般的な判定とも同一視できない。
- 報告（未検証）: 【版】旧 role-permissions-contract.ts:202-213 は0以上のJavaScript安全整数を受理する。Rust browser_role_mutations.rs:26-45, 126-130 は更新入力に同じ数値範囲を設ける一方、browser_member_removal.rs:370-382 と browser_role_mutations.rs:183-193 の保存済みMembership版はi32で比較し、上限で加算を拒否する。権限読取の版は browser_roles.rs:100-113 でi32かつ非負を要求する。旧の汎用版パーサとDB更新可能範囲は別である。
- 報告（未検証）: 【単独行パーサ・非該当】旧 role-permissions-contract.ts:113-158, 228-301 は5項目だけを持つplain object、Project ID、役割、操作、boolean、版を検証し、必要ならProject一致も検査して凍結済みの値を返す。Rust通常GETはSQL条件と型付き読取・固定表から応答を構築する（browser_roles.rs:95-124, 159-184）。JSのprototype、accessor、symbolや凍結を含む任意オブジェクト用の同等パーサではない。
- 報告（未検証）: 【行列パーサ・差】旧 role-permissions-contract.ts:304-360 は3役割それぞれに9個のbooleanが過不足なくある行列を検証・複製・凍結する。通常の旧Role変更では project-access-mutation-adapters.ts:229-263 がProject一致、重複なし、27行の完全性を検査して行列を組み立て、project-access-mutation.ts:402-424 が対象操作を参照する。Rust browser_member_removal.rs:404-426 は27行の件数と変更先のTASK_EXECUTEを参照するが、同じ汎用行列を組み立てず、全セルを使って対象タスクのrequiredOperationごとに判定しない。独立パーサとRole変更経路の両方に対応範囲の差がある。
- 報告（未検証）: 【更新経路】旧 roles/route-input.ts:214-233 はpermission入力を解析するが、roles/route-implementation.ts:230-255 は固定管理権限のため公開編集を拒否する。Rust browser_role_mutations.rs:112-117, 120-145 もpermission種別を受け付けず、role・leave・additionalRoleを扱う。したがって独立した旧パーサの存在を、通常APIで権限行を編集できる差として扱うべきではない。追加役割REQUEST_CREATORは旧 contract.ts:18-26 とRust browser_role_mutations.rs:26-45, 167-210 に対応する。

## Follow-up

- なし
