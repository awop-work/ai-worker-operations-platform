# finalizer-native-error-review-20261103 実行Summary

- Task: finalizer-native-error-review-20261103
- Worker: slot-2
- Attempt: 3fd30c47-bf85-4857-8353-a37b71c1f0f5
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T03:31:21.801Z

## 実行結果

指定範囲では、Finalizer transport のエラー識別子を使って配送や再試行を分岐する本番コードは見つからなかった。固定文言の組み込み Error への置換で主要な動作を維持できるが、宣言された読取範囲外の消費者と公開契約は確認できないため、全消費者の追跡は未完了。

## 変更Path

- なし

## 検証

- 指定された Runner ソース、テスト、要件、対象 Ticket の読み取りと参照検索: 完了。制約に従いテスト、実装、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観察: src/transport/finalizer-transport.ts:20-53 の factory は共通 message、独自 name と code を付け、WeakSet の object identity で発行済みか判定する。:125-127 と :205-207 は発行済みエラーだけを同一 object のまま再送出し、それ以外を固定エラーに変換する。この identity の差は実際の制御フローであり、完全な例外互換性を保ったまま registry を削除することはできない。
- 報告（未検証）: 観察: 指定範囲の本番消費者では src/execution/runner-finalizer-ingress.ts:196-205 は例外をそのまま伝播し、src/runtime/finalizer-production-loop.ts:122-137, 141-159 は例外の name、code、identity、message を調べず catch 後に待機して再試行する。src/runtime/remote-cancel-production-host.ts:1586-1620 は transport を生成・接続する。コードと name に依存する確認済みの利用は tests/transport/finalizer-transport.test.ts および tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:221-226 の assertion である。公開 export は存在するため、範囲外の import や外部利用について契約がないとは断定できない。
- 報告（未検証）: 観察: transport は payload parse と digest の照合、operation/project/task、scope と record の project/repository/task/execution の照合、session ID と generation の検証後に execute する（src/transport/finalizer-transport.ts:90-183）。ingress はさらに現行 session、runner、accepted message の形状と scope を検証する（src/execution/runner-finalizer-ingress.ts:134-181）。要件は古い Execution の拒否と再送の重複防止を求める（requirements/05-local-runner.md:137-143）。
- 報告（未検証）: 観察: execute は結果を NOT_NOTIFIED で記録し、terminal result の再送や不明な外部操作の照合を行う（src/finalizer/git-finalizer.ts:1124-1139, 1206-1244）。transport は sender の完了後にのみ markResultSent を呼び、sender 失敗時には mark しない（src/transport/finalizer-transport.ts:210-229）。production loop は ACCEPTED または DUPLICATE 以外を失敗として扱い、次回 pendingCommands を先に配送する（src/runtime/finalizer-production-loop.ts:125-158、src/finalizer/git-finalizer.ts:1247-1265）。ingress は配送前に pending result を保持し、失敗後の再配送で同じ結果を用いる（src/execution/runner-finalizer-ingress.ts:182-205）。
- 報告（未検証）: 提案: factory、code 型・一覧、WeakSet、guard を削除し、既存の拒否箇所と catch 境界で直接 new Error の固定された安全な文言を生成する。parse/digest と execute の catch は捕捉値を検査せず固定 Error に変換し、sender と mark の catch も元の例外や cause を露出しない。digest 不一致は catch 外で拒否するか、catch 内で一律変換する。検証順序、sender の選択・呼出し、await と mark の順序、ingress pending の保持を変えない。メッセージで分岐せず、wire contract や追加クラスを導入しない。
- 報告（未検証）: 制限: 現在の guard は実際に factory が発行した object を payload getter や注入された execute が投げた場合だけ素通しする。tests/transport/finalizer-transport.test.ts:246-270 はこの人工的な例を検査するが、確認した実 Finalizer はその factory を使わず、src/finalizer/git-finalizer.ts:1155-1164 は通常の Error を投げる。提案はこの fake 依存先での identity 保持を意図的に変更する。任意の投擲値をプロパティ検査なしで正規化する安全性は維持すべきである。
- 報告（未検証）: 未解決の安全上の制限: 送信成功後の mark が失敗した場合、永続化が実際に完了したかは例外だけでは判定できない。ingress の pending は残り、production loop は次回 Journal の NOT_NOTIFIED を走査するが、mark が書込み後に例外を投げた場合と書込み前に失敗した場合の実状態は異なる（src/transport/finalizer-transport.ts:219-227、src/execution/runner-finalizer-ingress.ts:182-205、src/finalizer/git-finalizer.ts:1247-1272）。再配送先の DUPLICATE 受入に依存する既存挙動を変えず、例外の種類だけから未送信と決めつけないこと。範囲外の Journal 実装と Control Plane の冪等性は未確認。
- 報告（未検証）: テスト提案: transport test の factory、descriptor、guard と issued identity に関する assertion を削除・変更し、拒否前の execute 不在、固定 Error による秘密値の非露出、send 失敗時に mark しないこと、send 成功後の mark 失敗、両 entrypoint の呼出し順・receiver・sender 選択を保持する（tests/transport/finalizer-transport.test.ts:118-208, 273-348, 350-523）。session test は code assertion を native Error の拒否に変更し、同一 Journal result の再配送、Git 1回、NOT_NOTIFIED から NOTIFIED、scope/session fence を保持する（tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:216-247）。追加候補は sender 成功後の mark が書込み前または書込み後に失敗する場合の再配送・実状態確認と、production loop の ACCEPTED／DUPLICATE／拒否後の再試行である。既存の該当ケースの有無は指定テスト以外を読めないため未確認。

## Follow-up

- 全本番消費者と公開契約の確定には、Runner 全体の import・利用箇所、および必要な Protocol／配布契約の読取範囲を追加する。
- 曖昧な mark の永続状態と再配送の安全性を確定するには、Operation Journal 実装と Control Plane の結果受入・重複排除契約の読取範囲が必要。
