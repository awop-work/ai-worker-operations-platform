# audit-automatic-analysis-registration-dec02 実行Summary

- Task: audit-automatic-analysis-registration-dec02
- Worker: slot-2
- Attempt: 39075ef2-7eae-41dc-9cbd-113547c466cf
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T08:28:58.681Z

## 実行結果

固定コミットの旧設定読取りとRustの処理順を確認し、既報の60条件の差を裏付けた。旧版の登録処理から定期処理の起動までの製品配線は、指定された読取範囲内では確認できなかった。

## 変更Path

- なし

## 検証

- git show 26d9455:src/control-server/analysis/automatic-initial-analysis.ts: runOnceは現行Restore Generationを取得し、予約済み・ACTIVE・無効化されていないRepositoryを走査する。処理済み委譲（IN_FLIGHT、ACCEPTED、FAILED）があれば先に要求を消費する。それ以外はALLOWEDなRepository Runner候補ごとにcurrentSetupを呼び、BASELINE_ALREADY_INITIALIZEDまたはDRAFT_REVIEWなら消費する。候補0件では設定読取りも既存Map・草案の検査も行わない。currentSetupはPROJECT_ADMINの初期解析操作権限が無効ならreadSetupより前にnullを返す。例外やnullも候補を飛ばす。
- git show 26d9455:src/control-server/persistence/project-dashboard-read-model-reader.ts; git show 26d9455:src/control-server/persistence/project-dashboard-read-model-map-mapping.ts: automatic-initial-analysis.ts:33の既定readSetupは実製品のcreateProjectAnalysisSetupReader。reader.ts:908–1008は登録者の有効なAdmin所属と世代を確認し、選択Repository、Map、DRAFT／SUBMITTED草案、Runnerを読み、projectMapProjectionを返す。同じ相関の再開可能Bindingがある場合はMap・草案を投影から除く。map-mapping.ts:312–337,490–495,529–539,561–576では、投影可能な草案がDRAFT_REVIEW、基準MapがBASELINE_ALREADY_INITIALIZEDにつながる。草案の適格性や進捗状態にも条件があるため、任意の草案行が必ずこの状態になるとは限らない。設定管理権限の判定はprojectionへ渡され、初期解析操作権限の事前確認とは別である。
- git show 81a55d6:crates/awop-control-plane/src/automatic_analysis.rs; git show 81a55d6:crates/awop-control-plane/src/main.rs: main.rs:283–288はstart_analysis時に製品ワーカーを起動する。automatic_analysis.rs:25–70は5秒ごとにNewExecution intakeを通して最大20件を走査する。同:254–284では行をロック後、委譲済みBinding、CURRENTなRepository Code Graph Map、DRAFT／SUBMITTED草案をRunner選択前に確認する。いずれかがあればissueを呼ばず、要求解除を同一トランザクションでcommitする。該当しなければissue成功時のみ解除する。
- 指定されたautomatic-analysis-pending-requests.tsvとinitial-analysis-claim-and-notification.mdの読取り: 60条件中48条件は要求の残存が一致し、12条件で旧版のみ残った。差の12件は既存MapまたはDRAFT／SUBMITTED草案があり、委譲状態がなしまたはPENDINGで、候補なしまたは旧設定参照条件を満たさない組合せ。実測は旧runOnceのメモリ保存先とRustの固定SQLを使った判定であり、Rust製品ループ全体、実DBトランザクション、実VPS発行の実測ではない。追加実験は行っていない。
- rg -n -i '初期解析|自動.*解析|基準Map|草案' requirements: requirements/09-interface-and-artifacts.md:87は登録時の永続予約、権限・Runner等の条件成立後の自動開始、利用不可時の予約保持、重複受付と不確定な委譲結果による自動再実行の防止を指定する。既存Map・草案を検出した予約の消費時点はこの箇所に明記されていない。requirements/08-maps.md:136には登録だけでは実行せず明示操作で開始するという記述もあり、両文書の整合は未解決。
- git grep -n -E 'initialAnalysisRequested: true|automaticInitialAnalysis|automatic-initial-analysis' 26d9455 -- src/control-server/persistence src/instrumentation.ts src/control-server/analysis: 指定範囲の検索では旧版の予約作成箇所およびワーカーの製品起動箇所を確認できなかった。範囲外への探索は行っていないため、登録から起動までの実製品配線全体は未確認。

## Findings

- なし

## Follow-up

- 登録処理と旧ワーカー起動の実製品配線を確認するには、その該当パスを読取範囲に追加する必要がある。
- 正式要件の自動開始と明示開始の記述の優先関係は、関連する確定済み判断を指定範囲で確認できていない。
