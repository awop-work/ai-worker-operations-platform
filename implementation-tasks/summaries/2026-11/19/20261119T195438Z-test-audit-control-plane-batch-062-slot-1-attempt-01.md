# test-audit-control-plane-batch-062 実行Summary

- Task: test-audit-control-plane-batch-062
- Worker: slot-1
- Attempt: 98baabdd-1b99-4260-a3ec-010bf3145a60
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:54:38.162Z

## 実行結果

静的調査では tests/unit/auth-server-runtime-owner.test.ts に14宣言・14 runtimeケースがあり、主分類は全件D（通常CIのコンパイル対象外）。Dは実行状況を示し、テストの価値が低いことを意味しない。各ケースの潜在的価値と分類の不確実性を併記した。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、CI workflow、3 tsconfig、compiled-test runner、関連テスト・要件: 14宣言を確認。通常CIのクリーンビルドでは対象がコンパイル・実行されないと判断。テスト実行・外部接続なし。

## Findings

- 報告（未検証）: CI根拠: .github/workflows/ci.yml:33-39 は npm run check を実行し、package.json:22-23,43-45,51-53 は3つのrepository出力をビルドしてコンパイル済みテストを実行する。tsconfig.control-plane-tests.json:38-161、tsconfig.repository-remaining.json:33-105、tsconfig.repository-maintenance.json:28-38 のincludeに対象ファイルはなく、対象名へのimportも調査した範囲で見つからない。scripts/quality/run-compiled-tests.ts:44-55,71-87,119-125 はdist内の既存.test.jsを収集するため、クリーンなビルドでは対象が発見されない。古いdistが残る環境での偶発的実行は否定できない。CIの実行記録は確認していない。
- 報告（未検証）: 件数: 主分類 D=14、A/B/C/E/F/U=0。潜在価値の評価は主分類とは独立し、下記のA候補は必要性の根拠があるが、他テストとの厳密な一意性を全件証明したものではない。B/Eは同じ入力境界・観測結果・障害を検出する代替を確認できず、Fは互換性や動的参照を根拠に証明できないため付与しない。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:198 — D、潜在価値U: Request/Auditの注入ブリッジ、共通authenticate/authorize、payload制限、getterの同一性を検査。認可境界の配線に関係するが同等検出の有無は未確定。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:236 — D、潜在的A候補: Request/Auditでauthorizeが異なる場合に起動拒否、STOPPED、disconnectを検査。認可境界の不一致を閉じる振る舞い。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:257 — D、潜在的A候補: 開始前後のgetter、二重起動、依存公開、revoke、二重停止、停止後の再起動拒否を一括検査。公開依存の同一性・凍結・内部情報非公開も含む。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:313 — D、潜在的A候補: 保留中のlease読取が終了するまでdisconnectしないこと、停止後の読取回数を検査。requirements/13-decisions.md:145-157 の安全Workerと停止時要件に関連するが、永続状態からの再開自体は検証しない。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:351 — D、潜在的A候補: local HTTP/Runner transport UNAVAILABLEで起動し、認証・cancel・task各操作が拒否され、任意transportが公開されないことを検査。安全Worker読取とdisconnectも検査。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:433 — D、潜在価値U: 注入OAuth providerとidentity callbackを専用getterで取得・呼出し、Prismaへの非委譲、依存の公開範囲と停止後拒否を検査。tests/unit/auth-server-bootstrap.test.ts:440-503 は下位compositionで一部類似するが、owner経由の同一境界ではない。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:493 — D、潜在的A候補: provider指定・callback未指定時、ownerのPrismaにGitHub数値IDをキーとするupsertが渡り、生成UUIDと更新フィールドを検査。モックであり実DBの一意性・永続化は保証しない。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:537 — D、潜在価値U: 開始前の二重stopがterminalとなり、clientを作らず、後のstartを拒否することを検査。実際の公開契約上の必要性と他テストとの重複は未確定。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:556 — D、潜在的A候補: startup保留中の並行start共有、再入拒否、開始前・開始中・停止後のgetter拒否、起動後の公開を検査。events順、promise同一性、getter読取回数など実装詳細に近いassertionも混在。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:632 — D、潜在的A候補: startup中の複数stopがstartupとdisconnectを待ち、STOPPING中はgetterとstartが拒否され、disconnectが一度だけ行われることを検査。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:684 — D、潜在的A候補: 不正URLによる共有startup失敗と、cleanup自体が失敗する際の同時stop・重複disconnect防止・redacted error・terminal stateを検査。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:718 — D、潜在的A候補: disconnect失敗時に同時stopが同じredacted errorを返し、causeを露出せず、依存を失効しSTOPPEDになることを2回検査。別owner間ではerror同一でないことも検査。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:748 — D、潜在的A候補: 不正originによるstartup失敗で入力をerror messageに露出せず、部分初期化clientをdisconnectし再起動を拒否することを検査。:684はcleanup失敗と同時stopを追加するが、この入力マーカー非露出の同一assertionは確認できない。
- 報告（未検証）: tests/unit/auth-server-runtime-owner.test.ts:769 — D、潜在的A候補: registerの非node環境no-op、nodeでの一度の起動、依存公開、transport操作欠落・不正型の拒否、手動signal handlerの重複防止とshutdownを検査。:861-873のProxyアクセス順は内部実装詳細でありケース全体の価値とは分けるべき。tests/unit/awop-05-11-c6-r1-owner-bridge.test.ts:47-120 は共有owner/registerの一部を検査するが、同じtransport欠落とsignal境界全体の代替ではない。
- 報告（未検証）: 動的登録: test() はすべてトップレベルの固定14件で、ループやデータ駆動による追加登録はない。:592-597と:668-673は6 getterへのassertionループ、:720-745はattempt=0,1の同一ケース内反復、:729-735は2つのstop結果の検査。:878-900は必須操作16組（registration.registerWithCredential、authentication.handleCredentialLifecycle/connectSession/verifyRequest、remoteCancel.claim/acceptResult/acceptPostRevertConfirmation、taskTransport.claim/acceptMessage、finalizerCommandQueue.claim/deliver、initialAnalysisTransport.claim/reportProgress/receive、conversationTransport.claim/deliver）、:901-904はoptionalのissueReauthenticationCode/reauthenticateWithCredentialの2値を検査し、いずれも別runtimeケースではない。
- 報告（未検証）: 指定baselineは926772ffe2e8b13644de942190671860012db6c7。会話に提供された開始時git statusの短縮HEADは926772fで一致するが、現在の完全HEADや作業ツリーを独立に検証する手段は使用していない。後続変更の証拠は調査中に見つかっていない。

## Follow-up

- なし
