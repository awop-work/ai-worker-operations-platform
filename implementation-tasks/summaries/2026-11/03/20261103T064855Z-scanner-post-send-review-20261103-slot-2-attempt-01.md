# scanner-post-send-review-20261103 実行Summary

- Task: scanner-post-send-review-20261103
- Worker: slot-2
- Attempt: 0a3b68a6-af7d-40a5-835c-65670ea96e86
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T06:48:55.462Z

## 実行結果

読み取り専用のレビューで、新たな認可境界の問題を含む3件の変更起因の問題を確認した。送信後にQueueがコピー・不正値・例外を返すケースと、Scanner応答が不正になるケースには同一インスタンス内の重複抑止が追加されている。指定された比較スナップショットとは照合したが、dispatch evidenceのハッシュが提示されていないため、比較元の同一性は未確認。

## 変更Path

- なし

## 検証

- diff -u <pre-refactor>/src/artifacts/<file> src/artifacts/<file>: Scanner、retry、support、redaction、compositionの差分を確認。指定Queue実装は比較スナップショットと同一だった。
- rg および nl による要件・Ticket・実装・対象テストの確認: 要件09の送信直前検査、失敗時の隔離、送信成功まで必須Artifactを完了させない条件と、C0/C2/R2の受入条件を照合した。実Queueは処理開始前にCredentialとProject Scopeを認可する。
- shasum -a 256 <対象ファイル>: 確認した主要ファイルは最後の2回のハッシュ取得間で変化していない。Scannerはf989b094b88a、retryはa1da6b9159f6、retry supportは74e53dec83e4で始まる。dispatch evidenceの比較元ハッシュは未提示。
- テスト実行: タスク契約により実行していない。所見はコードとテストの静的確認に基づく。

## Findings

- 報告（未検証）: [P1] 不確定結果から認可なしに本文を返さない — src/artifacts/artifact-secret-send-retry.ts:124。分離されたscan/send経路で送信コールバックが成功した後、Scannerが不正な応答を返すと、同ファイル:655で本文・metadataを含むpassed scanがuncertainArtifactsへ保存される。その後、別Projectまたは認可失効後のscopeで同じartifactIdだけを指定すると、同ファイル:204でQueueの認可前にキャッシュが返され、保存済み本文を取得できる。実Queueの認可はsrc/execution/execution-slots-queue.ts:619にある。キャッシュをscopeと認可に結び付け、少なくとも未認可の呼出しへ保存済みscanを返さない必要がある。完成済み結果にも同種の既存設計があるが、不確定結果への拡張は今回の差分である。
- 報告（未検証）: [P2] 失敗済みコールバック後の矛盾したINVALID_INPUTで送信再試行を打ち切らない — src/artifacts/artifact-secret-send-retry.ts:675。分離経路でScannerが送信コールバックを実行し、その送信が失敗した後にINVALID_INPUTを返すと、送信済みフラグはfalseのままでも直ちに例外となり、残りのmaxSendAttemptsを消費しない。比較元は非成功応答として送信上限まで再試行していた。コールバック実行後のINVALID_INPUTは入力検証前の失敗と矛盾するため、送信失敗として扱う必要がある。
- 報告（未検証）: [P2] 正常なscan結果のコピーを検査失敗にしない — src/artifacts/artifact-secret-scanner.ts:840。Queueがコールバック完了後に結果の浅いコピーを返すと、内容とScanner発行proofが同じでも参照同一性に失敗し、DETECTOR_FAILEDとして隔離される。比較元はこのコピーを受け入れていた。scanBeforeSendを使う伏字候補の再検査や分離scan/send経路は送信できなくなる。実Queueは現在同じ参照を返すため、影響は結果をコピーするQueue実装・ラッパーに限られる。結果の整合性とproofを検証しつつ、参照同一性だけには依存しない扱いが必要である。
- 報告（未検証）: [既存の制限] 入力とコールバックのproofを結び付けていない — src/artifacts/artifact-secret-send-retry.ts:239。combined経路の新しい比較はコールバックとScanner応答のproof同士を照合するが、元のinputとは照合しない。Scannerラッパーが要求Artifact Aの代わりに有効なArtifact Bを検査・送信し、Bのproofを返すとBが完了として記録される。Aの再呼出しではAのキャッシュがなく、Bが再送され得る。これは比較元にも存在する制限であり、通常の実Scanner自体が入力を取り違える証拠は確認していない。
- 報告（未検証）: [検証上の制限] 送信成功後の不正Scanner応答に対する不確定記録はインメモリであり、境界の再生成・プロセス再起動後の重複抑止や結果照合は確認できない。対象テストは主に即時Queueのスタブを使い、同一インスタンス内のコピー、不正値、例外、遅延、重複コールバックを検査している。

## Follow-up

- 実QueueのProject Scope拒否・認可失効を伴う不確定結果の再取得、送信失敗後の矛盾したINVALID_INPUT、scan結果の浅いコピーを対象テストに追加する。
- 入力と送信proofの対応、および不確定結果を境界再生成後にどう照合するかを確認する。
