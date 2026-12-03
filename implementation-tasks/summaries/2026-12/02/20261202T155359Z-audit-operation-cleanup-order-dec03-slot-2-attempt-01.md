# audit-operation-cleanup-order-dec03 実行Summary

- Task: audit-operation-cleanup-order-dec03
- Worker: slot-2
- Attempt: 73c3e2fb-b615-4997-a0e1-500ca309b0a7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:53:59.777Z

## 実行結果

固定版のソースを比較した結果、整理候補の優先順は概ね対応する一方、操作段階の選択では同一sequence・同一時刻のEVENTとRESULTがあると異なる順序になり得る。Rust側の整理パーサーと公開変換は指定された読取範囲外のため、全分岐の最終表示の一致までは判定できない。

## 変更Path

- なし

## 検証

- git show 26d9455:src/control-server/workflow/dashboard-cancel-cleanup-read.ts: 固定版を読取専用で確認。
- git show 81a55d6:crates/awop-control-plane/src/browser_dashboard_execution.rs: 固定版を読取専用で確認。
- 指定されたparity記録の関連箇所を検索・確認: 既存記録の対象範囲と未照合事項を確認。新たな実行試験は行っていない。

## Findings

- 報告（未検証）: 【観測順序】旧の整理候補はcleanupとして認識された有効・無効候補をsequence降順、observedAt降順、EVENT優先、observationIdのlocaleCompare降順で選ぶ。cleanupでない観測は除く。RustはSQLでsequence降順、observed降順、EVENT優先、IDのen-US-x-icu照合降順に並べ、dashboard_observationがSomeを返す最初の行を選ぶ。無効結果もSome(Err)なら後続の有効候補より優先される。ID照合の完全な同値性とパーサーの候補認識は指定範囲内だけでは確定できない。出典: 26d9455 src/control-server/workflow/dashboard-cancel-cleanup-read.ts:419-553、81a55d6 crates/awop-control-plane/src/browser_dashboard_execution.rs:175-185,215-237。
- 報告（未検証）: 【操作段階の順序差】旧の全観測選択はsequence、時刻、IDの順でsourceを考慮しない。Rustは同じSQL順序を全観測にも使い、同時刻・同sequenceではIDよりEVENTを優先する。最小例はRESULTとEVENTの2件でsequence・時刻が同じ、RESULTのIDが旧localeCompareで大きく、それぞれの直下currentStageが異なる場合。旧はRESULTの段階、RustはEVENTの段階を選ぶ。選択行に有効な段階がなければ双方ともexecutionのinternal stage、次にtask stageへフォールバックし、古い観測の段階は探さない。出典: 旧:599-628,738-746,763、Rust:175-197,208,281-286。
- 報告（未検証）: 【段階の取得】旧はcleanupObservation、cancelCleanup、cleanupの入れ子を最大2段たどり、最終レコードのcurrentStage、stage、internalStageを優先順に読む。不正な入れ子ではrootに戻る。Rustのstageは選択summaryの直下だけを読む。このため、1件の選択観測でも入れ子内だけに段階があると旧はその値、Rustはexecutionまたはtaskの段階を使い得る。出典: 旧:249-266,599-617、Rust:150-153,194-197,281-286。
- 報告（未検証）: 【操作状態】旧はcommandなしならoperation statusをnullとし、commandありなら最新RESULTのstatusがnullでない場合その値、それ以外はcommand statusを使い、既知の6状態以外をUNKNOWNにする。Rustはcommandなしでreceiveをnull、ありなら並び順で最初にresult_statusが存在する行を使い、なければstored statusを使って同じ6状態を正規化する。最新RESULTのstatusがnullで、それより古いRESULTに非null statusがある入力では、旧はcommand status、Rustは古いRESULT statusを選ぶ。ただし保存モデルでこの入力が成立するかは未確認。出典: 旧:580-596,746-765、Rust:145-158,198-205。
- 報告（未検証）: 【整理表示】旧は候補なしでもタスクがCANCELING/CANCELEDまたはcommandがCANCEL系ならprojectionを生成する。優先順位は4回目のFAILED、全段階確認と利用許可かつCANCELED・接続中AVAILABLE、CANCELING、その他PAUSED。失敗時は題名とRETRY・SHOW_PROCEDUREを出し、AVAILABLE以外ではAVAILABLEのRunner表示をPAUSEDにする。Rustも候補・command・taskに基づく同じ大枠の優先順位を持つが、観測が0件なら整理表示をNoneにする。またRunner行のAVAILABLEを使い、実行時セッションの接続状態を表示判定に含めない。Rustの出力はfailureStageをAVAILABLEやCANCELINGでもUNKNOWNにし、lastAttemptAtは候補や最新観測時刻で補う。旧の内部projectionではそれらのfailureStageやlastAttemptAtがnullになる場合があるため、公開変換後の差は別途確認が必要。出典: 旧:556-577,631-724、Rust:104-112,221-278。
- 報告（未検証）: 【既存記録】parity/map-dashboard-and-cleanup.md:3-9は、成功済み整理・CANCELED・現在のRunnerがAVAILABLE・実行時セッションがCLOSEDの場合に、旧公開表示がPAUSED、RustがAVAILABLEだったと記録する。同記録の試験は単一観測のため、今回の複数観測の順序差を実測した証拠ではない。parity/source-behavior-index.tsv:579も複数観測、他の操作状態、サービス依存を未照合としている。
- 報告（未検証）: 【依存失敗】旧の生成関数はread関数がない依存を生成時に拒否し、依存readの例外だけを固定メッセージのstore unavailable例外に置き換える。非ok outcomeはそのまま返し、ok/nullはnull、ok/recordはprojectionへ変換する。readCancelCleanupは同じreadを呼び、非okを保持し、okならcleanupまたはnullを返す。projection自体の例外は依存例外のcatch外。Rustの対応箇所は注入可能な同一APIではなく、DB読取エラーを?で伝播し、scope・ID・sequence検証失敗をFailure::Unavailableにする。両者の外部エラー応答や依存例外の完全な対応は、この2ファイルだけでは確定できない。出典: 旧:727-736,780-813、Rust:42-71,138-193,206。

## Follow-up

- 全分岐の公開表示と依存失敗の対応を確定するには、固定版のRust availability_cleanup.rs、旧公開表示変換、両版の呼出元とエラー変換を読取範囲に追加する必要がある。
- 上記の順序差はソースから導いた条件であり、保存行での成立性と公開GETへの影響は未検証。必要なら同sequence・同時刻のEVENTとRESULTを持つ専用DB fixtureで確認する。
