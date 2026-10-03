# AWOP-10-34 Coordinator検証

対象は2026-10-02のローカルSnapshot。製品コード・DBの変更、外部接続は行っていない。

## P1: Runner Credential更新ヘッダーのcross-origin redirect転送

- Repository: `awop-runner`、HEAD `c9a977ac94d2e1776174f72f74cce4126ceb6592`。
- `src/cancel/remote-cancel-http.ts:209`のfetchはredirect policyを指定せず、標準のfollowを使う。
- `src/cancel/remote-cancel-http.ts:291`はReplacement Credentialを`x-awop-replacement-credential`ヘッダーへ入れる。
- Credential更新応答が別Originへの307/308となった場合、Node fetchはAuthorizationを除去するが独自のReplacement Credentialヘッダーを転送する。登録時のPairing CodeなどPOST bodyにも同じ送信先固定の不足がある。
- 再現: Node 24.18.0でloopback上の異なる2 Originを作り、実Credentialではない固定Markerを使ったPOSTへ307を返す。観測結果は`redirected=true, replacementForwarded=true, authorizationForwarded=false`。送信先の制約違反を再現し、実Credential・外部サービスは使用していない。
- 影響: 誤設定または侵害された接続先/Proxyがredirectを返す条件で、新Credentialが登録済みOriginの外へ送信され得る。
- 最小修正候補: Credential/Pairing/Runner Transportのfetchでredirectを拒否し、全ての送信先を保存済みcanonical originへ固定する。
- 必要な回帰Test: 別Originへ307/308を返すローカルServerへ実Clientを向け、2番目のServerがCredentialヘッダーとPairing bodyを一切受信しないことを確認する。
- 再現の範囲: 実Clientと同じfetchオプションを用いたNode fetchのネットワークFixture。実Credential更新フロー全体は未実行。
- 追加確認: 現在のSourceの公開`verifyReplacement`へinertなCredential形式のMarkerを渡し、injected fetchがReplacementヘッダーを受け取ることと`RequestInit.redirect`が未指定であることを確認した。これは実Clientの送信設定の到達性を確認するもので、ネットワーク上のCredential lifecycle全体を実行したものではない。

## P1: Runner登録/認証通信のbody読取にtimeoutが効かない

- Repository/Snapshotは上記と同じ。
- `src/cancel/remote-cancel-http.ts:239-244`はHTTP headersを受け取るとResponseを返し、timeoutをclearする。
- 呼出元はその後にJSON bodyを待つ（例: `src/cancel/remote-cancel-http.ts:313`のregister/reauthenticate、`:294`のCredential更新）。
- 再現: 現在のSourceから`createRemoteCancelHttpClient`を読み、HTTP 200 headersと閉じないReadableStreamを返すinjected fetchを使用。timeoutMs=25に対し150ms後もregisterは未完了で、AbortSignalもabortされなかった。Fixtureのstreamを閉じて処理を終了した。
- 影響: 接続先がheaders後にbodyを停止するとPairing、再認証、Credential lifecycle、同Clientのclaim処理がtimeout設定を超えて待ち続け、後続操作が進まない。
- 最小修正候補: headers取得からbody読取・parse完了まで同じ有界timeoutを維持する。
- 必要な回帰Test: headersだけ返す/JSONを途中で止める応答を用い、公開Client APIが規定時間内にUNAVAILABLEを返し、待機stream/resourceを解放することを確認する。
- 再現の範囲: 実Sourceの公開registerメソッドとinjected Response。実ネットワークやKeychainは未使用。

## 検証

- 2つの一時FixtureはTypeScriptで作成し、Node 24.18.0で実行した。
- TypeScript 6.0.3のstrict型検査、noEmitで両Fixtureが成功した。
- Fixtureは一時領域だけに保存し、Sourceや永続Reportへローカル絶対Path・Raw Log・Credentialを転載しない。
- Workerの未確認指摘は、このEvidenceのConfirmed findingsへ追加する前に実コード・到達経路・運用前提を独立確認する。

## P1: 非loopback HTTPのPairingが送信処理まで到達する

- 現在のRunner Sourceの公開`register`に`http://nonloopback.invalid`とinert Pairing Markerを渡した。
- injected fetchがHTTP URLとPairing Codeを含むPOST bodyを受け取った。Parserで拒否されず、ネットワーク送信境界まで到達することを確認した。
- fetchを差し替えているためDNS解決・外部通信・実Pairing・Keychain書込みは行っていない。未信頼HTTPで実値を送れば平文となるが、今回実値を送信したEvidenceではない。
- Credential送信設定との共同FixtureはTypeScriptのstrict型検査が成功した。
