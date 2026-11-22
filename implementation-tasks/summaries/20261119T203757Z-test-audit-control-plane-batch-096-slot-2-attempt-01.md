# test-audit-control-plane-batch-096 実行Summary

- Task: test-audit-control-plane-batch-096
- Worker: slot-2
- Attempt: 41f4ffa0-96b8-478a-adf6-6d11f1cbc36b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:37:57.108Z

## 実行結果

静的調査: 15個のtest宣言、実行時に登録されるテストも15件。ループ内の入力は別テストとして登録されない。主分類はA=12、U=3、B=C=D=E=F=0。テストの価値とCI実行状況は別軸であり、実行されることは有用性や成功の証明ではない。宣言内の複数の振る舞いには別の評価が混在する。baseline 926772ffe2e8b13644de942190671860012db6c7は提示されたものを使用し、現在のHEADは独立検証していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、実装、package.json、CI workflow、TypeScript設定、compiled test runner、関連integration test、requirements/05-local-runner.md: 完了。テスト実行・外部接続・ファイル変更なし。CI実行結果および現在のHEADは未検証。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 のcheckはPRと手動実行で npm run check を呼ぶ。package.json:43-45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,71-122から対象unit testはコンパイル後に探索される。workflow内に対象ファイルのDatabase Gate指定は見当たらず、対象ファイルにskip条件はない。実際のCI結果や到達・成功は未確認。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:328 — A: server発行ID・owner・origin・generationの登録結果とPAUSED初期行、AVAILABLEでないことを確認。永続化はメモリ偽物で実DB保証ではない。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:358 — A: HTTP境界で不正code 401、成功200、再送409、保存失敗503と回復後成功、行数と未消費を検査。storeとDBは偽物で、実transaction rollbackの証明ではない。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:403 — A: client指定runnerId/ownerUserId/projectIdの混入を拒否し、consume/createに至らないことを検査。3項目同時投入で個別拒否までは証明しない。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:421 — A: tampered code、store拒否、異なるURL、余分なowner入力の4入力で拒否とrunner副作用なし。期限切れはstore.accept=falseという拒否模擬であり、時刻・期限判定自体は検証しない。ownerケースも認可済み別owner間の実データ検証ではない。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:456 — A: exchangeが受理済みでも異なるoriginを返した場合、unavailableとしrunner作成しない。特殊な偽storeの戻り値を使う防御境界。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:468 — A: 非credential registerのresponse-loss再送で同一結果・作成1回を確認。credential公開APIの再送挙動とは異なる。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:480 — A: credential初回発行後の再送がreauthentication-requiredで、runner作成とcredential発行がそれぞれ1回。tests/integration/awop-07-12-r6-runner-authentication.test.ts:130-146は実DBで類似再送を検査するが、偽issuerの呼出し回数など同一境界・故障ではないためBとは断定しない。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:496 — A: owner発行の再認証codeから同一runner・owner・generationと異なるcredential、runner再作成なしを確認。credentialローテーションは偽issuerの振る舞いで、実失効は未証明。実DB側の関連例はtests/integration/awop-07-12-r6-runner-authentication.test.ts:179-201。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:521 — A: malformed owner入力の非公開化とstore未接触、revoked proxyのunavailable、store例外のunavailableを検査。入力ループはnull、空object、ownerのみ、runnerId undefined、余分なproperty、throwing accessorの6種で、別途revoked proxyと正常形でstore例外を確認。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:553 — U: 並行2要求の1成功1拒否・runner行1つ・以降の同一replayを検査するが、競合排他は偽storeのregistrationInProgressで実装されているため、実DBの競合・atomicityを検出できるとは言えない。独立の有用性や同一境界の代替は未確定。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:575 — A: runner作成失敗後のunavailable・偽store未消費・retry成功を検査する回復ケース。ただし偽transactionはrollbackを実装せず、失敗が行追加前なので実DB rollbackを検証していない。HTTPの:358は別境界であり完全なB代替とはしない。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:680 — U: 2操作×callback=[undefined,fresh,existing]×exchange=[accepted,rejected]の12組を1テスト内で実行。拒否、replay、missing callback、reauthenticationでのfresh拒否、allocationとissuer実行を検査するが、callback後にrejectedを返す等の人工的スケジュールの到達可能性や独立価値は未確定。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:707 — A: 2操作それぞれで認証未設定ならexchange前にconfiguration invalid、issuer例外ならunavailableかつ内部情報を露出しない。allocation・eventsも検査。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:722 — A: 2操作×field=[一致,canonicalOrigin,runnerId,ownerUserId,controlServerOrigin,restoreGeneration]の12組と、2操作×generation=[-1n,MAX_SAFE_INTEGER+1n]の4組を1テストで実施。一致時のenvelope返却とidentity/generation不一致の拒否は重要な境界。Proxyの読み取り順・eventsの完全一致はC相当の実装順序依存が混在し、主分類Aをもって各assertionの維持を推奨するものではない。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:775 — U: factory例外をhandler内でconfiguration invalidとしrunner未作成、偽exchangeがそのエラーを飲み込んでrejectedを返すと外側がPairing Code rejectedとなることを検査。偽exchangeによる握り潰しがproductionで到達するか未確認で、実運用上の有用性は判断保留。
- 報告（未検証）: tests/unit/awop-05-02-runner-registration.test.ts:443,532,681-704,708-719,733-772 のループはtest()の内側であり、入力展開は登録件数を増やさない。また途中のassert失敗で後続入力は実行されない。Aは重要な境界を検出する暫定的な保持分類であり、全リポジトリに同じ検出が存在しないことの証明ではない。Dは非到達や無意味なassertionの証拠不足、Eは実境界の反復対象でないため割り当てていない。

## Follow-up

- Uの3件は実PairingExchange/storeの到達可能な戻り値と既存の実DB競合テストを照合し、削除候補か保持かを別途判断する。
- :421の有効期限と:575の真のtransaction rollbackは、別の実DBテストによる保証を確認する。
