// Le ombre. Di norma il confronto lo fa la scheda grafica. Dove non lo sa fare (gli iPhone simulati, per esempio) risulta in ombra
// tutto il tavolo: allora si prova la stessa cosa con il conto fatto a mano, e se nemmeno quello riesce si gioca senza ombre.
import * as T from 'three';

const SEMPLICE = /float depth = texture2D\( shadowMap, shadowCoord\.xy \)\.r;[\s\S]*?#endif/; // l'ombra «Basic» di three.js, dura e a gradini
export const A_MANO = /* glsl */`
				vec2 largo = shadowRadius / shadowMapSize; float giro = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.283185307; shadow = 0.0;
				for ( int i = 0; i < 5; i ++ ) {
					float a = float( i ) * 2.399963229728653 + giro; vec2 p = ( shadowCoord.xy + vec2( cos( a ), sin( a ) ) * sqrt( ( float( i ) + 0.5 ) / 5.0 ) * largo ) * shadowMapSize - 0.5, q = floor( p ), f = p - q;
					vec4 v = step( vec4( shadowCoord.z ), vec4( texture2D( shadowMap, ( q + vec2( 0.5, 0.5 ) ) / shadowMapSize ).r, texture2D( shadowMap, ( q + vec2( 1.5, 0.5 ) ) / shadowMapSize ).r, texture2D( shadowMap, ( q + vec2( 0.5, 1.5 ) ) / shadowMapSize ).r, texture2D( shadowMap, ( q + vec2( 1.5, 1.5 ) ) / shadowMapSize ).r ) );
					shadow += mix( mix( v.x, v.y, f.x ), mix( v.z, v.w, f.x ), f.y ) * 0.2;
				}`;
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(SEMPLICE, () => A_MANO);

// un foglio al sole, coperto per metà: la metà coperta deve uscire scura e l'altra chiara
export function scegliOmbre(r) {
  const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10), sole = new T.DirectionalLight('#FFF', 1), foglio = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShadowMaterial({ color: '#000', opacity: 1 })), tappo = new T.Mesh(new T.PlaneGeometry(1, 2), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })), q = new T.WebGLRenderTarget(8, 8), b = new Uint8Array(4);
  sc.background = new T.Color('#FFF'); cam.position.z = 5; sole.position.z = 5; sole.shadow.mapSize.set(64, 64); Object.assign(sole.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 9 }); tappo.position.set(-0.5, 0, 1); sole.castShadow = tappo.castShadow = foglio.receiveShadow = true; sc.add(sole, foglio, tappo);
  const luce = (x) => { r.readRenderTargetPixels(q, x, 4, 1, 1, b); return b[0]; }, riesce = (tipo) => { r.shadowMap.type = tipo; r.shadowMap.needsUpdate = true; r.setRenderTarget(q); r.render(sc, cam); const bene = luce(1) < 60 && luce(6) > 200; r.setRenderTarget(null); return bene; };
  const come = riesce(T.PCFShadowMap) ? 'scheda' : riesce(T.BasicShadowMap) ? 'mano' : 'senza'; if (come === 'senza') r.shadowMap.enabled = false;
  q.dispose(); sole.dispose(); for (const m of [foglio, tappo]) { m.geometry.dispose(); m.material.dispose(); } return come;
}
