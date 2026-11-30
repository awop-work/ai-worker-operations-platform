# test-audit-runner-batch-046 実行Summary

- Task: test-audit-runner-batch-046
- Worker: slot-1
- Attempt: d2ebaabc-22b2-440a-95d1-10c99751e9e8
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-20T06:36:44.565Z

## 実行結果

静的調査。対象は test 登録構文21か所、t.test構文8か所。正常に親が最後まで進む場合、トップレベル26件と子53件の計79登録。暫定一次分類は A 74、U 5、B/C/D/E/F 各0。Aは重要な境界・障害を検出する暫定評価であり、全Runnerテストとの同一境界比較による一意性は未証明のため、監査全体をpartialとする。テスト実行なし。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連requirements・R6 ticket: 実施。テスト・コードは実行していない。

## Findings

- 報告（未検証）: 実行状況と価値は別軸。package.json:15-23、tsconfig.test.json:4-8、.github/workflows/ci.yml:72-76より、コンパイルと先行CI工程が成功すれば対象は通常のunit収集対象。実際のCI成功や全子テストの到達は未確認。実行対象であることはAの根拠でもD否定の完全な証明でもない。
- 報告（未検証）: 仕様根拠: specのimplementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R6-production-remote-cancel-transport.md:61-90は5つのcredential authority操作、認証済みtransport、秘密非露出、旧Session/Generation拒否を要求。requirements/10-deployment-and-quality.md:99,126,134はKeychain、失効、復旧を要求。以下、特記なければ全パスはrunnerのtests/unit/awop-07-12-r6-remote-cancel-http.test.ts。
- 報告（未検証）: 対象行151 親 A: 5操作の入力・認証header・POST先・結果を検証。行153 子5件 A: inspect、verifyReplacement、finalizeCredentialRevocation、abortCredentialRotation、resolveCredentialRotation。固定的getter順も検証するが、それ自体は低価値の実装詳細になり得る。
- 報告（未検証）: 行174 親 A: 拒否時にcredential getterを読まず送信もしないことを検証。行177 子21件: inspect、verifyReplacementのそれぞれ binding/requestId/generation の6件 A。finalizeCredentialRevocation、abortCredentialRotation、resolveCredentialRotationのそれぞれ binding/requestId/generation/handle の12件 A。残る各operationのhandleGetter計3件 U: 同一例外の伝播とgetter順は検証するが、公開契約としての必要性や安定した代替の有無は未確認。
- 報告（未検証）: 行205 親 U: 4子に加え、malformed currentCredentialと例外を投げるreplacementCredential getterの競合で後者の例外優先を直接検証するが、その優先順位の契約上の根拠は未確認。行208 子4件 A: inspect/malformed credential、verifyReplacement/malformed currentCredential、verifyReplacement/malformed replacementCredential、finalizeCredentialRevocation/malformed currentCredential。各々契約エラーとPOSTなしを検証し、読取順のassertionも含む。
- 報告（未検証）: 行228 親 A: 直接のreauthenticateCredential adapterでreplacementをBearerに使うことを検証。行235 子4件 A: inspect/absent credential、verifyReplacement/absent currentCredential、verifyReplacement/absent replacementCredential、finalizeCredentialRevocation/absent currentCredential。省略時のheaderを検証するが返却result自体はassertしていない。行252 子5件 A: inspect、verifyReplacement、finalizeCredentialRevocation、abortCredentialRotation、resolveCredentialRotationのmalformed responseを各々拒否。
- 報告（未検証）: 行262 親 U: 子3件に加え、inspectがverifyReplacement応答を、finalizeCredentialRevocationがresolveCredentialRotation応答を受理することを直接検証する。operation相関なしの互換性要件は未確認であり、不要や安全と断定できない。行268 子3件 A: HTTP 400→REJECTED、401→AUTHENTICATION_REQUIRED、503→UNAVAILABLEをauthority inspect経由で検証。行872のpost-Revert検証は異なる公開操作と400の結果形式を使うため、同一境界のBとはしない。
- 報告（未検証）: 行287 A: ISO metadataをDateに変換しlifecycle AVAILABLE/renewal不要に至る。行314 A: issuedAt不正、expiresAt非正規表現、期限不一致の3入力を単一テスト内で逐次検証しPAUSED、reason、秘密非露出を確認。3件の個別登録ではない。
- 報告（未検証）: 行331 A: 登録でKeychain保存後にcredentialを含まないstate/結果を公開。行390 A: Keychain失敗時にstate未保存・エラー秘密非露出。行427 親 A: 7子による登録と再認証の異なるadmission効果。行446 子7件 A: missing、foreign Runner、foreign owner、foreign origin、stale、registration with foreign previous state、registration with newer previous generation。前5件は拒否と状態不変、後2件はcredential保存/更新とstate保存を確認。
- 報告（未検証）: 行511 A: newer generationとequal-generation replayを同じ登録テスト内で連続試行し、binding、更新、状態と結果を確認。行582 親 A: state保存失敗時の復旧。行595 子4件 A: restored/unused、refused/cleared、throws/cleared、refused/throws。rollback後のcredentialとstate、clear失敗までの効果を検証。
- 報告（未検証）: 行664 A: session/connect、claim、result、post-Revertの固定path、認証header、本文の秘密非露出、confirmation本文を検証。行767 A: 不正session/snapshotをcredential読取前に拒否し、BigIntを含むpayloadを送信しない。行802 A: 503の後の再送成功と同一body。行849 A: timeout時のabortとUNAVAILABLEを検証するが、タイトルのretryableは再試行しておらず、このテスト単独では未検証。
- 報告（未検証）: 行872 A: post-Revertの400→REJECTED、401/403認証、408/425/429/503一時障害を逐次確認する単一登録。行913 A: mock filesystemへの0600書込み、rename呼出し、秘密非混入、読み戻し。rename対象の正しさや実filesystemのatomicityは証明しない。
- 報告（未検証）: 行946 の生成6件はいずれも A: Remote Cancel claim/result/confirmation × registration/credential。登録state読込中またはcredential読取中のSession失効後に送信せず、読取回数も確認。行986 A: result送信開始後のSession失効でも既送信結果を完了できる。行1020 A: 409 stale特定body、別conflict、不正JSON、400 stale body、401、503、さらにstalled bodyとfetchのtimeoutを単一登録内で検証。
- 報告（未検証）: 登録数の内訳: トップレベル静的test構文20か所＋生成用test構文1か所（method=[claim,result,confirmation] × boundary=[registration,credential]で6登録）＝26件。子構文8か所＝5+21+4+4+5+3+7+4=53件。親自身の直接assertionと子の双方を計上している。親内の逐次ループは登録数に加えない。親の早期失敗時には後続子が登録されない可能性がある。
- 報告（未検証）: Aの一部にはgetter読取順、完全なmock呼出順、Object.freezeなど低価値のassertionが混在し、テスト単位のA判定はそれら全ての維持を推奨する意味ではない。B/Eは同一入力境界・結果・faultを満たす具体的代替が確認できず、Fも互換性・動的参照まで証明できないため付与しない。すべてmock fetch/storeであり実HTTPS/Keychainの保証ではない。
- 報告（未検証）: 基準commitは指定ceec19caf5a86c11c8bd5c9709473338aa5586ae。提供された開始時git statusは短縮HEAD ceec19cを示すが、現在の完全なHEADやその後の変更は読取可能なgitコマンドがなく独立検証していない。

## Follow-up

- 各Aについて関連するRunnerテストをさらに比較し、同じ入力境界・結果・faultを網羅する安定した代替が存在しないことを確認する。
- authority応答operation非相関およびgetter例外の優先順位を、固定Protocol契約と互換性要件に照合する。
- CIの実行履歴と現在HEADを、許可された読み取り手段で確認する。
