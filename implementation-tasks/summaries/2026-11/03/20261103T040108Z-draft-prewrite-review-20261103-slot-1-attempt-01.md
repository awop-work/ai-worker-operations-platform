# draft-prewrite-review-20261103 実行Summary

- Task: draft-prewrite-review-20261103
- Worker: slot-1
- Attempt: 715b8045-1f03-4697-8204-64892172247c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T04:01:08.343Z

## 実行結果

読み取り専用レビューで、ロールバック済みの拒否後に正当な再送が阻止される回帰と、任意の例外の code を信頼する既存のエラー変換、追加された入れ子の三項演算子を確認した。テストと型検査は契約に従い実行していないため、現在のソースハッシュに対する成功は確認できない。

## 変更Path

- なし

## 検証

- 指定範囲のソース、差分、対象 Ticket とユニットテストを読み取り: 完了。AWOP-03-03-R3-pr7 は拒否後の同一 Operation 再送と、保存前の受理済み記録禁止を要求している。
- shasum -a 256: 検査時の SHA-256: contract-draft-repository.ts cbea1c5054ccfd66af602b7635d36f1cd4ef5116bb325a330642a6035990a424; contract-draft-contract.ts 5512ed5345c0d3184c62b622fe159804f84ab650812d29a55f8fdfe074158293; request-repository.ts 40ede8b56e6d94e143413f1aaf37e568371444ecc29d05ecc46723c32e62a55c; requester-runner-supervisor-result-ingress.ts 1a05aa9948e5858d61c69a0cf5675109ce9d1ef56a44f91d15bc5d8a0bebc9f7; D1 unit f33421e70ffdc7df6f424cad4a7ac906a0a732d7596642cae098a0a8dbfef5ec; Supervisor unit fce11536a0966597286e6339aca7f5549941867d70842e20e614f83ab1c1dbb6。これらは検査時のハッシュであり、テスト済みハッシュではない。
- テスト・型検査: 実行禁止のため未実施。Ticket に記載された過去の成功結果を現在の差分の検証結果として扱えない。

## Findings

- 報告（未検証）: [P1] 既知のロールバック後も同一 Operation が永久に拒否される。src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:375 は Draft 保存の全例外を persistenceFailures に記録し、同ファイル:288 は後続の保存を止める。例えば OPEN Clarifying があると contract-draft-repository.ts:1040 で作成した行は request-repository.ts:403 の遷移拒否により transaction がロールバックされるが、Clarifying 解消後に同じ有効な Result を再送しても保存へ進めない。AWOP-03-03-R3-pr7 の「拒否後の同一Operation再送」が正しい Result を処理できる条件に反する。これは今回追加された失敗記録による回帰。提案: transaction の確実なロールバックを表す信頼できる明示的な結果と、コミット成否不明の失敗を区別し、前者だけ再試行可能にする。後者は重複保存防止を維持する。OPEN 解消後の再送と、コミット後例外の両方を検証する。
- 報告（未検証）: [P2] 例外の code を任意のオブジェクトから読み、stale／scope と判定している。requester-runner-supervisor-result-ingress.ts:81 と :109 の Draft および Clarifying の両 wrapper は Reflect.get(error, "code") の値を信頼するため、保存ポートが同名の偽 code を投げれば実際の検証結果に関係なく認可拒否や stale を返す。これは従来からの処理であり、pre-write の新しい戻り値だけでは全ての同種 wrapper は修正されていない。提案: 任意の例外は汎用失敗に正規化し、分類が必要な場合は検証箇所で作られた信頼できる明示的な結果を用いる。getter や偽 code の試験は現在、Draft 準備中の clock 例外のみを対象としている。
- 報告（未検証）: [P3] requester-runner-supervisor-result-ingress.ts:368 の新しい pre-write 理由変換は入れ子の三項演算子であり、複雑な条件判断を避けるという依頼に反する。提案: switch または独立した順次分岐で INVALID、STALE、SCOPE を明示する。

## Follow-up

- 確認済みの事実: prepareResultIngress は scope 不一致と requestVersion 欠落を実際の値から判定し、それ以外の準備例外を INVALID に正規化する。transaction 開始前に Draft 保存や受理済み index の更新はない。
- 確認済みの事実: result は command 取得、再認可、restore generation／digest 検証の後に replay index を参照する。コミット後に例外を投げる模擬ケースでは再保存を防ぐテストが存在するが、実行結果は未確認。
- 未確認: 指定 read scope に requirements 本文と integration test は含まれないため、Ticket が引用する要件本文、実 DB のロールバック、現在の typecheck・CI 結果は検証していない。対象要件と実 DB の検証結果を追加で照合する。
