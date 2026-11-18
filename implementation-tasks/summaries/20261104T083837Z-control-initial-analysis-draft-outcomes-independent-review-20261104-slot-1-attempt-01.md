# control-initial-analysis-draft-outcomes-independent-review-20261104 実行Summary

- Task: control-initial-analysis-draft-outcomes-independent-review-20261104
- Worker: slot-1
- Attempt: 6c152f87-6c42-4ce1-aafb-b4c15024ad6e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T08:38:37.686Z

## 実行結果

読み取り専用で対象差分、HEADの旧実装、直接のconsumerとテストを照合した。依存設定の失敗時期と、条件式の簡素化に指摘がある。

## 変更Path

- なし

## 検証

- git diff -w / git show HEAD（対象ソースと直接テスト）: 静的に照合した。契約に従いテスト、DB、socket、ネットワークは実行していない。

## Findings

- 報告（未検証）: [P2] 不正な依存設定の検出が生成時から受信時へ遅延した。src/control-server/runner/initial-analysis-runner-draft-ingress.ts:159-165 は不正なrepositoryやnowに対して常にUNAVAILABLEを返すダミーのpersistを生成する。HEADでは生成時に例外を送出していた。src/control-server/runner/initial-analysis-runner-transport.ts:638-652 はそのオブジェクトを受け入れるため、transportの生成やcommand送信は成功し、Draft受信後に初めてUNKNOWNになる。設定不備を早期検出する必要がある場合は、生成時の失敗を維持する設計が必要。
- 報告（未検証）: [P2] 長い混合条件をなくす指示がDraft scope判定に残っている。src/control-server/runner/initial-analysis-runner-draft-ingress.ts:234-239 はProject、Repository、Task、解析モード、scope種別の6条件を一つにまとめ、同ファイル:91-95も既存Draftの4つの識別条件をまとめている。個別または意味の近い判定に分けると、bindingMatchesと同様に判断を追いやすい。
- 報告（未検証）: 観測: 通常の既存Draftは識別子と構造が一致すればDUPLICATE、異なればCONFLICTとなる。create失敗後の再読込は、同一内容ならDUPLICATE、識別子不一致ならCONFLICT、同一識別子で内容不一致または再読込で見つからなければUNAVAILABLEというHEADの分類を維持する。transportはそれぞれ成功、RESULT_MISMATCH、UNKNOWNに変換する。
- 報告（未検証）: 観測: malformed ingress入力は新たにINPUT_INVALIDとして返り、transportもINPUT_INVALIDに変換する。HEADのtransportは旧INPUT_INVALID例外を特別扱いせずUNKNOWNに変換していたため、外部から見える分類が変わる。予期しない例外は引き続きUNKNOWNに変換される。旧Draft ingressのカスタムエラーファミリーとthrow-onlyのfail helperは削除されている。
- 報告（未検証）: カバレッジ: tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:458-477 の競合はfake repositoryによる再読込であり、実DBの並行transactionではない。内容が異なるDraftの競合後再読込、再読込自体の失敗、不正な依存設定の生成時挙動を直接検証していない。実DBとsocketの動作は今回未検証で、worker報告のテスト成功も独立には再実行していない。

## Follow-up

- 依存設定の検出時期とmalformed入力のtransport分類の変更を意図したものとして確認し、必要に応じて旧挙動を維持する。
- 残るDraft scope条件を簡素化し、競合後の異なる内容と再読込失敗を対象テストに追加する。専用テストDBと必要なsocket環境で統合動作を確認する。
