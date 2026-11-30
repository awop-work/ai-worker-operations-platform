# test-audit-inventory-aggregate-runner 実行Summary

- Task: test-audit-inventory-aggregate-runner
- Worker: slot-3
- Attempt: 5cfc6222-f8d5-40d3-81f6-788fb2618a33
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-20T04:38:16.021Z

## 実行結果

指定された受理済みRunner報告を、既存の照合Summaryから報告単位で転記した。分類値は原則として潜在登録ノード単位であり、実行数ではない。元報告そのものの全件照合と全体算術の検証は行っていないため部分結果とする。保留報告の代替評価・再審査、テスト実行、外部接続、ファイル変更はしていない。

## 変更Path

- なし

## 検証

- 読み取り専用: 指定範囲の照合SummaryとCoordinator照合記録の閲覧: 部分的に完了。元報告の全件・受理台帳・現snapshotは独立照合していない。テスト、外部接続、ファイル変更なし。

## Findings

- 報告（未検証）: 【表の読み方】各行は batch: 宣言数/潜在登録数; A,B,C,D,E,F,U。省略された分類は転記元で0とされる。分類は潜在登録単位に正規化された報告値で、宣言単位の分類とは限らない。原報告の分類は独立に再評価していない。元報告の個別パスは各照合Summaryの該当行に記載されている。
- 報告（未検証）: 【001–015】001: 1/1; D1。002: 40/40; A39 U1。003: 16/28; A26 C1 U1。004: 11/11; A7 C3 U1。005: 18/18; A14 D1 U3。006: 18/18; A13 C1 U4。008: 18/23; A22 U1。011: 16/16; A16。012: 11/12; A10 U2。013: 15/15; A9 C1 U5。014: 7/7; A5 U2。015: 17/44; A38 U6。出典: spec/implementation-tasks/summaries/2026-11/20/20261120T030523Z-test-audit-normalize-runner-001-015-slot-3-attempt-01.md:24-36。004と005等はgate有効時の潜在最大数。
- 報告（未検証）: 【016–030】016: 18/46; A45 U1。017: 18/26; A23 D3。019: 12/12; A12。020: 7/7; A7。021: 12/12; A12。022: 12/12; A12。023: 9/9; A9。024: 12/12; A12。025: 14/14; A14。026: 11/11; A11。027: 21/21; A21。028: 18/18; A17 U1。029: 13/13; A11 U2。030: 10/11; A10 U1。出典: spec/implementation-tasks/summaries/2026-11/20/20261120T030821Z-test-audit-normalize-runner-016-030-slot-1-attempt-01.md:24-38。同照合はpartialで、全importや重複の網羅検証は未了。
- 報告（未検証）: 【032–042】032: 18/18; A16 U2。033: 13/13; A13。034: 15/15; A14 U1。035: 21/31; A31。036: 18/19; A18 U1。037: 12/12; A11 U1。038: 21/21; A21。039: 13/13; A13。040: 15/15; A15。041: 18/18; A18。042: 7/7; A6 U1。出典: spec/implementation-tasks/summaries/2026-11/20/20261120T031140Z-test-audit-normalize-runner-032-037-slot-1-attempt-01.md:24-30、spec/implementation-tasks/summaries/2026-11/20/20261120T033658Z-test-audit-normalize-runner-038-042-slot-1-attempt-01.md:24-28。035の31は親1と条件付き子3を含むノード数で、リーフ最大30。
- 報告（未検証）: 【044–052】044: 16/16; A10 C1 U5。045: 14/21; A20 B1。047: 19/26; A24 U2。048: 16/18; A18。049: 21/21; A21。050: 11/11; A10 U1。051: 36/42; 原報告 A39 B2 C1、ただしB2の完全代替性は保留。052: 10/10; A9 U1。出典: spec/implementation-tasks/summaries/2026-11/20/20261120T033723Z-test-audit-normalize-runner-044-052-slot-2-attempt-01.md:25-33、spec/implementation-tasks/summaries/2026-11/20/20261120T035200Z-coordinator-runner-audit-corrections.md:5。047の26は親と最大8子を含む。048の原報告には内訳の宣言数に誤記があるが、照合Summaryは合計18ノードを整合と記載。
- 報告（未検証）: 【054–063】054: 13/13; A13。055: 17/17; A16 U1。056: 6/7; A7。057: 19/21; A21。058: 12/12; A11 U1。059: 11/11; A11。060: 10/10; A9 U1。061: 18/18; A16 U2。062: 12/12; A12。063: 21/21; A18 U3。出典: spec/implementation-tasks/summaries/2026-11/20/20261120T033712Z-test-audit-normalize-runner-054-063-slot-3-attempt-01.md:24-31。同照合はpartialで、分類や間接importの網羅検証は未了。
- 報告（未検証）: 【064–079】064: 原報告8宣言・A8だが列挙と照合は7宣言・7件のみ。8件目と潜在登録数は要照合。065: 18/18; A18。066: 30/32; A30 U2。067: 17/17; A17。068: 13/22; A20 U2。070: 17/27; A24 U3。071: 13/32; A31 U1。072: 16/22; A18 U4。073: 18/18; A18。075: 5/5; A5。076: 18/18; A15 B1 U2、Bの等価性は未確定。077: 17/17; A17。078: 7/7; A3 U4。079: 12/13; 原報告A13、比較漏れが指摘され分類確定は要照合。出典: spec/implementation-tasks/summaries/2026-11/20/20261120T035200Z-coordinator-runner-audit-corrections.md:3-6、および同ディレクトリの20261120T034227Z-test-audit-normalize-runner-064-slot-1-attempt-01.md:12-24から20261120T035902Z-test-audit-normalize-runner-079-slot-2-attempt-01.md:12-24までの各batch別照合Summary。
- 報告（未検証）: 【宣言と登録の差】066は宣言A28 U2に対し登録A30 U2、068は宣言A11 U2に対し登録A20 U2、070は宣言A14 U3に対し登録A24 U3、071は宣言A12 U1に対し登録A31 U1。072は宣言Aのみ14、Uのみ1、A/U混在1であり、混在宣言を単一分類へ押し込めない。出典: 各batch別照合Summaryの12行、およびspec/implementation-tasks/summaries/2026-11/20/20261120T035256Z-test-audit-normalize-runner-072-slot-2-attempt-01.md:24。
- 報告（未検証）: 【Dの軸】001のD1はRunner CIでの非選択という実行・選択状態であり無価値を意味しない。一方005のD1は名称にある条件を誘発できないという検査内容の問題、017のD3は別拒否経路に関する懸念であり、Dを一律に実行状態のみとして扱えない。出典: spec/implementation-tasks/summaries/2026-11/20/20261120T030523Z-test-audit-normalize-runner-001-015-slot-3-attempt-01.md:25,29、spec/implementation-tasks/summaries/2026-11/20/20261120T030821Z-test-audit-normalize-runner-016-030-slot-1-attempt-01.md:26,39。
- 報告（未検証）: 【同一単位で一致する部分集合】032–037は97宣言、潜在ノード108＝A103＋U5、B/C/D/E/Fは0。035の親子を含むノード単位であり、独立したリーフケース数や実行数ではない。出典: spec/implementation-tasks/summaries/2026-11/20/20261120T031140Z-test-audit-normalize-runner-032-037-slot-1-attempt-01.md:12,25-30。054–063は139宣言、潜在登録142＝A134＋U8、B/C/D/E/Fは0。出典: spec/implementation-tasks/summaries/2026-11/20/20261120T033712Z-test-audit-normalize-runner-054-063-slot-3-attempt-01.md:12,24-31。二つの部分集合は親子ノードの扱いと報告間重複の全容を確認していないため、さらに合算しない。
- 報告（未検証）: 【対象外と未確認】指定リスト以外の007、009、010、018、031、043、046、053、069、074は本表に含めない。これらの状態を本調査で新たに判定していない。受理状態はタスク契約を前提とし、独立した受理台帳は未確認。分類や潜在登録は実行・成功の証拠ではなく、自己ホスト環境のgate値も未確認。

## Follow-up

- 各元報告と受理台帳を照合し、表の転記および未確認の単位を検証する。特に064の8件目、051のB2、076のB1、079のA分類について既存の保留判断を尊重したまま要照合として扱う。
- 全対象のimport、副作用、条件付き登録と報告間重複を同一snapshotで確認した後に限り、同じ単位で一致する追加の部分集合を算出する。実行実績が必要な場合は別途承認された証拠を用いる。
