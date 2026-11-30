# runner-remote-cancel-session-review-20261107 実行Summary

- Task: runner-remote-cancel-session-review-20261107
- Worker: slot-1
- Attempt: 794961dc-13d4-401b-8c34-c2232684ce2d
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-07T03:35:31.092Z

## 実行結果

Runner は claim 応答待ち中に Session が切断・置換されても、旧 Session の command を Finalizer へ進め得る。これは Remote Cancel と Session の明示的な受入条件に反する。実サービスでの操作や旧 Result の受理は、この証拠からは確認できない。

## 変更Path

- なし

## 検証

- 指定資料と Runner ソースの読み取り、対象差分と HEAD の比較: 完了。テスト、プローブ、アプリケーションは実行していない。

## Findings

- 報告（未検証）: 【確認済み】[Remote Cancel loop](../../[local path omitted] は反復の先頭で Session ID と Generation を照合するが、非同期 claim の完了後は再照合せず command を send に渡す。send は Finalizer 実行後、捕捉済み Session で Result 送信を試みる（同ファイル:135、197）。切断・再接続後も旧 command の処理が進む経路であり、[R6 の受入条件](../../[local path omitted] の旧 Session 拒否条件](../../[local path omitted]
- 報告（未検証）: 【確認済み】[Transport Session](../../[local path omitted] は切断時に active Session を退役し、再接続時に新 Session を設定する。同実装には message 用の Session・Generation 検証があるが、Remote Cancel loop の Finalizer 呼び出しにはその検証が接続されていない。Finalizer は Session currentness を受け取らず、[Journal context](../../[local path omitted] Runner 由来の固定識別子と生成時の Generation を使う。
- 報告（未検証）: 【確認済み】[Finalizer](../../[local path omitted] は Journal 登録後、NEW の場合に mutation を許可する。Close は Remote の状態と identity を確認してから実行し、通知消失後の重複 mutation を抑える仕組みはあるが、Journal の重複判定は現在の Transport Session の認可確認ではない。Session が pendingCommands の取得中や Finalizer の非同期処理中に変わる場合も再照合がないため進行し得るが、提示された子 Process プローブが直接検証したのは claim 中の切替である。
- 報告（未検証）: 【報告された再現と限界】[プローブ](../../[local path omitted] は実装の Transport Session、loop、Finalizer、Journal を組み合わせる一方、connect 用 fetch、Credential・権限、claim、Result、repository binding、process runner を差し替える。process runner は実際にローカル Node 子 Process を起動し、[fixture](../../[local path omitted] は view 応答と marker 書き込みで Close を模擬する。[報告](../../[local path omitted] は通常・切断・再接続・Generation 変更の4条件で模擬 Close と模擬 Result 送信への到達を記録する。これは実 GitHub CLI、実サーバーでの claim、旧 Result の受理、実 GitHub 操作の証拠ではない。今回プローブは再実行しておらず、参照先の配置・生成物と報告結果の独立検証も行っていない。
- 報告（未検証）: 【確認済み】読み取り専用の HEAD 比較では、反復先頭の照合、pending 処理、claim 後の send の順序は現在の Worktree 候補より前にも存在する。Finalizer と Journal には現在差分があるため、候補全体の影響がないとまでは断定しない。
- 報告（未検証）: 【提案】Session の失効・置換と非同期 claim、pending 回復、外部操作開始、Result 送信の境界を一貫して扱い、Journal の再実行安全性を維持する修正と、それぞれの切替時点を制御する検証が必要。既に開始した外部 Process の扱いは、未実行 command の拒否と分けて設計する必要がある。

## Follow-up

- 実際の Control Plane による旧 Session・旧 dispatch attempt の Result 拒否、および進行中 Process の失効時の扱いは、この読み取り範囲と模擬 transport だけでは確定できない。
