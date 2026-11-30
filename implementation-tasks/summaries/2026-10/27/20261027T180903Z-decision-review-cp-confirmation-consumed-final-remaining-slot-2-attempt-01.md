# decision-review-cp-confirmation-consumed-final-remaining 実行Summary

- Task: decision-review-cp-confirmation-consumed-final-remaining
- Worker: slot-2
- Attempt: 5272bcd8-b02b-462b-80f1-84060eac678e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T18:09:03.174Z

## 実行結果

読み取り専用の静的レビューでは、具体的な挙動退行や、この変更に対して対応を要するテスト不足は確認されませんでした。以前の指摘にあった判断軸の混在は解消されています。実行時の同時実行とロールバックは今回検証していません。

## 変更Path

- なし

## 検証

- shasum -a 256 と原本・現行ソースの diff: 指定された原本 8852e5236ae9c1f2aa2b115f1cb4c2d5c537ce0e00bbe8da7f8898dbff0c3bf1、現行 299489b2f96407bc23b128820ffda226eb4966b7332fe96feb34f326780bf274、unit test 446a89768e6f45ec3741b42d7dc790a38504f6a0b9502fef1822ee2bc3411c6a の SHA-256 が一致。Git commit ではなくファイル内容を比較。
- 対象ソース、unit・DB integration test、D2 Ticket、指定要件と適用スキルの静的確認: 完了。依頼条件に従い、テスト、ビルド、DB、ネットワークは実行していない。

## Findings

- 報告（未検証）: 観察: src/control-server/confirmation-code/confirmation-code-verification-port.ts:565 の Project・invite・canonical email は同じ招待先への binding としてまとまり、user、restore generation、CONSUMED status、code generation はそれぞれ独立した guard になっている。以前の b40999be 指摘にあった hasMismatchedIdentity と hasInvalidConsumedState の軸の混在は、コメント追加だけではなく条件自体の分離で解消されている。
- 報告（未検証）: 観察: 原本との差分は当該 guard の分割とコメントだけ。比較順は projectId、inviteId、canonicalEmail、userId、restoreGeneration、status、generation の safe integer、generation < 1 のままで、最初の失敗で短絡し同じ invariant error を投げる。各 property/getter の到達時の読み取り回数も同じで、generation は safe integer 判定失敗時に1回、それ以外の検査時に2回、成功時の返却で Audit 後にもう1回読まれる。
- 報告（未検証）: 観察: 同ファイル:667 では消費結果の invariant 検査が Audit append より前、成功値の生成が Audit append より後であり、返却値と caller-owned transaction に渡す位置も原本から変わっていない。
- 報告（未検証）: 観察: tests/unit/confirmation-code-verification-port.test.ts:290 の新テストは、repository の consumed record の status getter が lifecycle の検査時には CONSUMED、port の再検査時には PENDING を返すようにし、2回の読み取り、invariant error、Audit 未実行を確認する。getter の全組合せを実行で固定するテストではないが、今回の差分については静的比較で順序と短絡を確認でき、追加を要する具体的な回帰は特定していない。
- 報告（未検証）: 観察: lifecycle unit test は期限、本人不一致、再利用、試行上限とメモリ上の競合を扱う。tests/integration/awop-02-06-confirmation-code.test.ts:609、:698 には実DBでの一件勝利と Audit 失敗時の消費 rollback のケースがあるが、実行には専用DBの opt-in と設定が必要。D2 Ticket は過去の実DB 9件成功を記録しているものの、今回の現行ファイルに対する実行証拠ではない。
- 報告（未検証）: 未確認: 静的比較や stub は実DBの競合・Audit rollback を証明しない。D2 が参照する requirements/09-interface-and-artifacts.md は指定読取範囲外のため確認していない。今回の guard 分割に独立した処理群の追加や役割を失った旧経路は見られず、ファイル分割や不要コード削除の具体的必要性は確認されなかった。

## Follow-up

- なし
