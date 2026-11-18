# control-conflict-repository-v2-review-20261109 実行Summary

- Task: control-conflict-repository-v2-review-20261109
- Worker: slot-1
- Attempt: e9782413-9f4d-4ed0-b0da-6681299ba26e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-09T13:59:27.129Z

## 実行結果

改訂候補を元実装、前回報告、指定Ticketと照合した。前回の2件の回帰はコード上解消されており、新たに修正を要する行動・プライバシー上の回帰は確認しなかった。実DBでのrollbackは未検証。

## 変更Path

- なし

## 検証

- shasum -a 256: 元source、改訂patch、改訂source、前回reportの各ハッシュが契約の指定値と一致した。
- テスト・DB検証: 契約に従い実行していない。Coordinator報告の69件、typecheck、対象lintの成功は独立に確認していない。

## Findings

- 報告（未検証）: 観察: 改訂sourceのsrc/control-server/persistence/conflict-decision-repository.ts:465では、findManyの結果に対するmapとPromise.allがcatch内にある。map getterや添字getterからの通常の例外はstore unavailableへ変換され、前回報告の走査時の情報漏えいは解消されている。追加unit testはmap getterの例外を確認するが、添字getterは明示的には確認していない。
- 報告（未検証）: 観察: 同source:144のJSON変換は元実装と同じinput.map(convert)を使うため、独自map、Array species、穴、継承添字に関する元の走査方法を維持する。ローカルのnative Error sentinelはidentityでのみ判定され、最初の不正値で再帰を中断する。その他の例外はstorage境界へ伝播して秘匿される。追加unit testは独自mapを検証するが、speciesと先行する不正値による短絡は個別には検証していない。
- 報告（未検証）: 観察: 同source:370ではgeneration fenceがJSON変換より先に同一transactionで実行され、fence errorはidentityを維持して再送出される。不正JSONはDecision write前にinvalidと判定され、予期しない変換例外はstore unavailableに分類される。追加unit testはstale generationと不正JSONの優先順、例外の秘匿を検証する。
- 報告（未検証）: 観察: 単独transactionでは不正JSON時にcallbackがinvalidを返して終了し、その後createが拒否する。fenceは読み取りで、Decision writeは行われない。caller-owned transactionでは拒否を外側まで伝播すれば先行writeもrollbackされるが、呼び出し元が例外を捕捉してtransactionを継続した場合のrollbackは保証されない。追加integration testは前者を対象としているが、実DBでは未実行。
- 報告（未検証）: 観察: 同source:224、:267、:415では、Project付き複合検索、Snapshot integrity検証、Task・Node参照とtrusted actorのbindingが維持されている。指定Ticketのcross-project非推測、generation、hashおよび参照bindingの要件に照らし、差分から境界の後退は確認しなかった。
- 報告（未検証）: 観察: listは全recordを検査した後に結果配列の順序でscope／invariantを選ぶため、元実装の非同期reject順と、複数の不正行や予期しない例外が同時に存在する場合の失敗分類が変わり得る。いずれもlistを拒否し、通常の内部例外は秘匿されるため、確認できた範囲で実質的な安全性・プライバシーへの影響は見当たらない。
- 報告（未検証）: 観察: 改訂候補はrepository固有のerror code、fieldおよび型判定exportを削除し、固定messageのnative Errorへ変更する。指定されたcontrol-server内にそれらの利用箇所は見つからなかったが、指定範囲外の利用者との互換性はこのレビューでは確認していない。

## Follow-up

- 最終grouped validationで専用test DBを使い、追加されたcaller-owned transaction rollback testと必要なDB integration testを実行する。
- species、添字getter、先行する不正値の短絡については、必要に応じて回帰テストを追加する。
