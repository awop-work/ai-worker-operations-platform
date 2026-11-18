# explore-command-native-errors-design-review-20261109 実行Summary

- Task: explore-command-native-errors-design-review-20261109
- Worker: slot-1
- Attempt: 81deed81-44ba-449c-b114-cbede0d7aa64
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-09T08:15:42.846Z

## 実行結果

指定範囲の調査では、検証ごとに生成した native Error をローカル変数で識別する方法が、既存の throw 契約と拒否理由を維持しながら Error factory と WeakSet を除去できる最小案と判断した。ただし、HTTP 境界と指定範囲外の全 caller は確認できないため、全 consumer の追跡は未完了。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts: afe3af508b77fb528a587469f608ec2d7aa53508766eaa3d7819e71910ae45f4。指定された契約のハッシュと一致。
- 指定された workflow、runner-transport、unit／D0 integration tests の静的検索と関連箇所の読取: 実施。テスト、DB、ネットワーク接続、実装は指示どおり実行していない。

## Findings

- 報告（未検証）: 観測: src/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts:120 は defineErrorFamily で factory と identity 判定を作る。:862–936 の外側 catch は、その family の失敗を再送出し、それ以外の thrown value を汎用 INPUT_INVALID に変換する。局所 catch には別の固定理由へ変換するものがあり、予期しない値が常に外側 catch に届くわけではない。:746–765 の scope catch や :883–889 の ID catch も含め、現在の変換と順序を維持する必要がある。
- 報告（未検証）: 観測: 指定 production 範囲の直接 caller は task-workflow-production-input.ts:286 の Command 作成、task-workflow-production.ts:97 の発行済み Command 再検証、explore-worker-result/explore-worker-result-contract.ts:982 の Result 内 Command 検証、explore-result-acceptance/explore-result-acceptance-input.ts:271 の正規化 Result 内 Command 検証。後二者は例外をそれぞれ RESULT_COMMAND_INVALID と TypeError("command") に変換する。Command 内の digest 関数も検証を呼び、explore-result-acceptance/explore-result-acceptance.ts:324 は発行済みと提出済み Command の digest を照合する。
- 報告（未検証）: 観測: task-workflow-production.ts:235 は stage 検証後に Result・Evidence・次 Command の transaction を開始し、:185–225 の replay 判定は例外を false とする。runner-transport/task-transport.ts:225–310 の diagnostic allowlist に Explore Command 自体のコードは含まれず、Result や acceptance のコードは含まれる。同 :320–355 は descriptor と allowlist で診断値を限定し、:2848–2856 は workflow 例外を transport rejection または unavailable に変換する。Command の code／field を単にテスト専用と断定することはできない。
- 報告（未検証）: 提案: explore-worker-command-contract.ts の検証ヘルパーと fail を validateExploreWorkerCommand の呼出し単位の閉包に置き、fail が固定メッセージ、code、field を持つ new Error を直接生成し、直近の自分の Error をローカル変数に保持して throw する。外側 catch は参照一致した Error だけを再送出し、その他は現在どおり固定 INPUT_INVALID に変換する。各呼出しが独立した変数を持つため再入にも対応し、外部から投げられた値の code、field、name、getter を信用しない。局所 catch の位置、評価順、正規化結果、固定コード・field・メッセージを維持する。capability registry や他の Error family は変更しない。
- 報告（未検証）: 提案の影響範囲: 主変更は explore-worker-command/explore-worker-command-contract.ts。isExploreWorkerCommandError と factory の削除に伴い、tests/unit/awop-04-04-d0-explore-execution-result.test.ts と tests/integration/awop-04-04-d0/explore-execution-result.test.ts の identity 判定を、実際の拒否結果と固定 code／field の検証に更新する。既存の thrown Error の name や公開された factory／predicate を外部 consumer が契約として使う場合は互換性判断が必要。指定範囲内の検索では production consumer は見つからなかったが、範囲外は未確認。
- 報告（未検証）: トレードオフ: ヘルパーを閉包へ移す差分は大きく見えるが、Result union を全ヘルパーと caller に伝播させる変更より既存の throw 契約を保ちやすい。通常の validation failure と予期しない thrown value を内部で区別しつつ、外側 catch が後者を INPUT_INVALID に変換する既存挙動は残る。予期しない値を別の外部結果として露出することは挙動変更になる。
- 報告（未検証）: 検証提案: D0 unit／integration に加え、awop-04-04-d1-explore-accept-next-action.test.ts と awop-04-13-result-continuation.test.ts を対象に、複数不正時の最初の拒否理由、既存の局所 catch による変換、偽装 code／field、getter・Proxy が投げる値、再入、readOnly・scope、digest と transport diagnostic を確認する。最終統合では変更対象の型検査、lint、diff check と必要な CI Gate を実施し、実 DB・browser 確認は契約どおり後段へ残す。
- 報告（未検証）: 未解決: 読取範囲外の HTTP route、その他の repository 全体の import／consumer、および shared error-family の実装は調査していない。したがって HTTP 応答の正確な対応、既存 Error の name の完全な互換性、全 production caller の網羅はこの報告だけでは確定できない。要件 04-workflow、D0 Ticket、awop-typescript と型・入力境界の参照を確認した。

## Follow-up

- 実装前の統合担当による確認として、許可された範囲で repository 全体の Command export 利用箇所、shared error-family の name の設定、HTTP route の transport error 変換を照合する。
