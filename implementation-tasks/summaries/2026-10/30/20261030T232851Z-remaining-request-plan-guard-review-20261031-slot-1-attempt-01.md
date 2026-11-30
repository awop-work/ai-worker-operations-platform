# remaining-request-plan-guard-review-20261031 実行Summary

- Task: remaining-request-plan-guard-review-20261031
- Worker: slot-1
- Attempt: 6e7dcd21-aa8d-4dfc-932a-c85f5e209c9c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-30T23:28:51.097Z

## 実行結果

複合条件の検索と主要な認可、再送、Plan、結果受理経路の確認により、独立した判断が残る箇所を特定した。指摘は保守性上の改善候補であり、現時点で動作不良を断定するものではない。ファイル全体の周辺制御フローと指定テスト全体の精読は完了していないため、網羅的なレビューとは判定しない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/request/request-plan-control.ts: 指定された 7ef6100da91307ff76a825577f324e9df57377e9488c898e2ab12e37477ea284 と一致。
- rg -n '\|\||&&' src/control-server/request/request-plan-control.ts: ファイル全体の複合条件を列挙し、主要箇所の周辺コードを確認。テストは実行していない。

## Findings

- 報告（未検証）: src/control-server/request/request-plan-control.ts:588 — Runner target の project、requester、owner、binding project、binding Runner の各 identity を一つの OR で拒否する。現在は全値を先に parse し、その後この順で短絡し、次に generation を検査する。所有者と Project／Binding は別の不変条件なので、同じ順の guard に分けると境界変更時の見落としを抑えられる。根拠: requirements/03-request-contract.md:72、:82、requirements/09-interface-and-artifacts.md:113。tests/unit/awop-09-21-c2-request-plan-control.test.ts:461 は owner 不一致と mutation 前の拒否を確認するが、他の identity の組合せや parse 順は当該テストからは確認できない。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:722 — Plan context の Project、Request、Requester identity をまとめ、続く request version、contract version、承認状態だけを分割している。順序は Project 比較、Request identifier の parse・比較、Requester identifier の parse・比較で、前の不一致は後続 parse を抑止する。異なる identity 軸を順序どおり分け、STALE と parse error の優先順位を維持する。根拠: requirements/03-request-contract.md:96、:197。tests/unit/awop-09-21-c2-request-plan-control.test.ts:593 は scope と古い contract を扱うが、この3軸の短絡順を確認する証拠は未確認。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:823 — replay 判定が Project、Request、承認 Contract identity と scope digest、Task 数を一つの OR に混在させる。現在はその順で評価し、すべて一致した場合だけ各 Task の内容照合へ進む。identity と Plan 内容の一致を順序を保って分けると、承認境界と replay 内容の変更理由を個別に追える。根拠: requirements/03-request-contract.md:96、:191、requirements/09-interface-and-artifacts.md:117。tests/unit/awop-09-21-c2-request-plan-control.test.ts:682 は3つの lookup で replay と Task ID を確認するが、各不一致の短絡順は未確認。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:1154 と :1583 — 既存操作の replay／duplicate 判定で、Request・actor identity と operation、version、payload または entry point・本文を混在させる。:1154 は project、request、actor、operation、contract ID、contract number、request version、payload の順、:1583 は command 存在後に request、actor、entry point、operation、text の順で短絡する。identity と実行内容を分ける際も同じ拒否結果と後続 read の順序を維持する。根拠: requirements/09-interface-and-artifacts.md:117、requirements/03-request-contract.md:82。tests/unit/awop-09-21-c2-request-plan-control.test.ts:491 は会話の冪等性を扱うが、各複合条件の評価順を保証する証拠は未確認。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:1812 — 初期 Plan proposal の Project・Request identity に requestVersion の存在判定が混在し、いずれも PROJECT_SCOPE を返す。現在は Project、Request、version 存在の順で短絡し、その後 context を読む。identity と version 必須性を同じエラーと順序のまま別 guard にできる。根拠: requirements/03-request-contract.md:96、:197。tests/unit/awop-09-21-c2-request-plan-control.test.ts:593 は承認済み Plan の生成と stale contract を確認するが、各条件の優先順は未確認。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:1919 — approved projection の検索は Request の形状、Project／Request identity、Requester 型、承認状態、Contract の形状・identity・ID 型を順に AND で評価する。Request の承認と Contract の所属は別の判断で、変更時に検索条件内で混同しやすい。形状の安全な短絡を保ちつつ Request と Contract の条件を分けることを提案する。根拠: requirements/03-request-contract.md:96、:191。tests/unit/awop-09-21-c2-request-plan-control.test.ts:1084 は Project scope と混在 Assignee を扱うが、projection の各不一致の証拠は未確認。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:2016 と :2065 — 表示上の review 可否は権限、Requester identity、Task の割当状態を AND し、revision 実行側は Requester identity と割当状態を OR で拒否する。判断軸は独立しており、画面の可否と mutation 境界で対応を追いにくい。順序を保った明示 guard を検討し、実行側の AUTHORIZATION_DENIED と full-Plan の制約を維持する。根拠: requirements/03-request-contract.md:29、:96。tests/unit/awop-09-21-c2-request-plan-control.test.ts:1084 は混在 Assignee の拒否を扱い、:970 は認可 identity の順を確認する。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:2096 と :2209 — revision と review の context guard は、null、承認状態、Project、Request、Contract identity の順で短絡する。承認状態と3種類の identity は独立した変更理由を持つため、現在の順で分離できる。特に parseProject／identifier は後続で例外を発生し得るので、先行する STALE の優先順位を変えない。根拠: requirements/03-request-contract.md:96、:191。tests/unit/awop-09-21-c2-request-plan-control.test.ts:881、:970 は review と認可を扱うが、context の複数不一致時の順序は未確認。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:2280、:2315 — 結果受理時に Project・actor user・actor role をまとめ、続いて別 guard で Runner・Session identity をまとめる。前者は Project、user、role、後者は Runner、Session の順で短絡する。各 identity を分けても、Runner lookup 前の認可拒否、generation と binding の検査、command read 前の STALE を維持する必要がある。根拠: requirements/09-interface-and-artifacts.md:113、requirements/03-request-contract.md:197。tests/unit/awop-09-21-c2-request-plan-control.test.ts:816 は stale Session と replay を確認するが、他の identity の優先順位は未確認。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:2553、:2559、:2569 — 承認結果を Plan に反映する transaction で、membership 状態と permission、binding 状態と Runner／Session、Request 状態・所有者・version と Contract／Approval の存在・version・digest・root identity がそれぞれ複合される。順序は各行の左から右で、membership と permission の read は guard 前、Request／Contract／Approval の read は Promise.all で並行実行される。独立した判断を順に分けても lock、read、transaction、エラーコード、Plan 作成前の拒否を変えない。根拠: requirements/03-request-contract.md:27、:96、:191、:197。指定 unit test の :816 と integration test の :292 は結果／承認の代表経路を扱うが、これらの transaction 内条件と複数失敗時の順序を個別に保証する証拠は未確認。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:2577、:2588 — evidence 判定は承認済み references の配列形状・要素型、提案 reference の Project identity・承認済み ID 所属、さらに各 evidence の状態・generation を混在させる。順序は配列形状、要素型、各提案の Project、ID 所属、次いで各 evidence の lock/read、状態、generation。validation と所属・状態・世代を分ける際は短絡、lock/read 回数、STALE の field を維持する。根拠: requirements/03-request-contract.md:86、:191、:197。指定 integration test は空 evidenceRefs を使っており、これらの境界についての証拠は未確認。
- 報告（未検証）: src/control-server/request/request-plan-control.ts:2615 — 既存 Plan の Project、Request、任意 Contract identity、revision を一つの OR で照合する。順序はこの列挙順で、Contract ID が null のときその比較を省略し、全条件通過後に結果を保存する。identity と revision を分け、保存前の STALE と null 時の評価を維持する。根拠: requirements/03-request-contract.md:96、:191、requirements/09-interface-and-artifacts.md:117。指定テストで各不一致と保存抑止を個別に確認する証拠は未確認。

## Follow-up

- 残る無条件コードと各 guard の呼出経路、指定された両テストの未精読部分を確認し、他の独立条件や既存の検証を補完する。特に replay、CLI create、結果受理の全分岐を再確認する。
- 同一フィールドの型・形式検証、単一 status の許容値、null ガードに依存する安全な dereference は機械的に分割しない。変更前に、必要な箇所だけ複数失敗時の error priority、短絡順、読み取り・副作用の抑止を確認する。
