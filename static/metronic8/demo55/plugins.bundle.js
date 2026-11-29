    (function (e, t) {
        "object" == typeof exports && "undefined" != typeof module
            ? t(exports)
            : "function" == typeof define && define.amd
              ? define(["exports"], t)
              : t(((e = "undefined" != typeof globalThis ? globalThis : e || self).Popper = {}));
    })(this, function (e) {
        "use strict";
        function t(e) {
            if (null == e) return window;
            if ("[object Window]" !== e.toString()) {
                var t = e.ownerDocument;
                return (t && t.defaultView) || window;
            }
            return e;
        }
        function n(e) {
            return e instanceof t(e).Element || e instanceof Element;
        }
        function i(e) {
            return e instanceof t(e).HTMLElement || e instanceof HTMLElement;
        }
        function r(e) {
            return "undefined" != typeof ShadowRoot && (e instanceof t(e).ShadowRoot || e instanceof ShadowRoot);
        }
        var s = Math.max,
            a = Math.min,
            o = Math.round;
        function l() {
            var e = navigator.userAgentData;
            return null != e && e.brands && Array.isArray(e.brands)
                ? e.brands
                      .map(function (e) {
                          return e.brand + "/" + e.version;
                      })
                      .join(" ")
                : navigator.userAgent;
        }
        function c() {
            return !/^((?!chrome|android).)*safari/i.test(l());
        }
        function u(e, r, s) {
            void 0 === r && (r = !1), void 0 === s && (s = !1);
            var a = e.getBoundingClientRect(),
                l = 1,
                u = 1;
            r &&
                i(e) &&
                ((l = (e.offsetWidth > 0 && o(a.width) / e.offsetWidth) || 1),
                (u = (e.offsetHeight > 0 && o(a.height) / e.offsetHeight) || 1));
            var d = (n(e) ? t(e) : window).visualViewport,
                h = !c() && s,
                f = (a.left + (h && d ? d.offsetLeft : 0)) / l,
                p = (a.top + (h && d ? d.offsetTop : 0)) / u,
                m = a.width / l,
                g = a.height / u;
            return { width: m, height: g, top: p, right: f + m, bottom: p + g, left: f, x: f, y: p };
        }
        function d(e) {
            var n = t(e);
            return { scrollLeft: n.pageXOffset, scrollTop: n.pageYOffset };
        }
        function h(e) {
            return e ? (e.nodeName || "").toLowerCase() : null;
        }
        function f(e) {
            return ((n(e) ? e.ownerDocument : e.document) || window.document).documentElement;
        }
        function p(e) {
            return u(f(e)).left + d(e).scrollLeft;
        }
        function m(e) {
            return t(e).getComputedStyle(e);
        }
        function g(e) {
            var t = m(e),
                n = t.overflow,
                i = t.overflowX,
                r = t.overflowY;
            return /auto|scroll|overlay|hidden/.test(n + r + i);
        }
        function v(e, n, r) {
            void 0 === r && (r = !1);
            var s,
                a,
                l = i(n),
                c =
                    i(n) &&
                    (function (e) {
                        var t = e.getBoundingClientRect(),
                            n = o(t.width) / e.offsetWidth || 1,
                            i = o(t.height) / e.offsetHeight || 1;
                        return 1 !== n || 1 !== i;
                    })(n),
                m = f(n),
                v = u(e, c, r),
                y = { scrollLeft: 0, scrollTop: 0 },
                b = { x: 0, y: 0 };
            return (
                (l || (!l && !r)) &&
                    (("body" !== h(n) || g(m)) &&
                        (y =
                            (s = n) !== t(s) && i(s)
                                ? { scrollLeft: (a = s).scrollLeft, scrollTop: a.scrollTop }
                                : d(s)),
                    i(n) ? (((b = u(n, !0)).x += n.clientLeft), (b.y += n.clientTop)) : m && (b.x = p(m))),
                { x: v.left + y.scrollLeft - b.x, y: v.top + y.scrollTop - b.y, width: v.width, height: v.height }
            );
        }
        function y(e) {
            var t = u(e),
                n = e.offsetWidth,
                i = e.offsetHeight;
            return (
                Math.abs(t.width - n) <= 1 && (n = t.width),
                Math.abs(t.height - i) <= 1 && (i = t.height),
                { x: e.offsetLeft, y: e.offsetTop, width: n, height: i }
            );
        }
        function b(e) {
            return "html" === h(e) ? e : e.assignedSlot || e.parentNode || (r(e) ? e.host : null) || f(e);
        }
        function x(e) {
            return ["html", "body", "#document"].indexOf(h(e)) >= 0 ? e.ownerDocument.body : i(e) && g(e) ? e : x(b(e));
        }
        function _(e, n) {
            var i;
            void 0 === n && (n = []);
            var r = x(e),
                s = r === (null == (i = e.ownerDocument) ? void 0 : i.body),
                a = t(r),
                o = s ? [a].concat(a.visualViewport || [], g(r) ? r : []) : r,
                l = n.concat(o);
            return s ? l : l.concat(_(b(o)));
        }
        function w(e) {
            return ["table", "td", "th"].indexOf(h(e)) >= 0;
        }
        function k(e) {
            return i(e) && "fixed" !== m(e).position ? e.offsetParent : null;
        }
        function M(e) {
            for (var n = t(e), s = k(e); s && w(s) && "static" === m(s).position; ) s = k(s);
            return s && ("html" === h(s) || ("body" === h(s) && "static" === m(s).position))
                ? n
                : s ||
                      (function (e) {
                          var t = /firefox/i.test(l());
                          if (/Trident/i.test(l()) && i(e) && "fixed" === m(e).position) return null;
                          var n = b(e);
                          for (r(n) && (n = n.host); i(n) && ["html", "body"].indexOf(h(n)) < 0; ) {
                              var s = m(n);
                              if (
                                  "none" !== s.transform ||
                                  "none" !== s.perspective ||
                                  "paint" === s.contain ||
                                  -1 !== ["transform", "perspective"].indexOf(s.willChange) ||
                                  (t && "filter" === s.willChange) ||
                                  (t && s.filter && "none" !== s.filter)
                              )
                                  return n;
                              n = n.parentNode;
                          }
                          return null;
                      })(e) ||
                      n;
        }
        var S = "top",
            A = "bottom",
            L = "right",
            T = "left",
            C = "auto",
            D = [S, A, L, T],
            E = "start",
            O = "end",
            P = "viewport",
            Y = "popper",
            I = D.reduce(function (e, t) {
                return e.concat([t + "-" + E, t + "-" + O]);
            }, []),
            N = [].concat(D, [C]).reduce(function (e, t) {
                return e.concat([t, t + "-" + E, t + "-" + O]);
            }, []),
            H = [
                "beforeRead",
                "read",
                "afterRead",
                "beforeMain",
                "main",
                "afterMain",
                "beforeWrite",
                "write",
                "afterWrite",
            ];
        function j(e) {
            var t = new Map(),
                n = new Set(),
                i = [];
            function r(e) {
                n.add(e.name),
                    [].concat(e.requires || [], e.requiresIfExists || []).forEach(function (e) {
                        if (!n.has(e)) {
                            var i = t.get(e);
                            i && r(i);
                        }
                    }),
                    i.push(e);
            }
            return (
                e.forEach(function (e) {
                    t.set(e.name, e);
                }),
                e.forEach(function (e) {
                    n.has(e.name) || r(e);
                }),
                i
            );
        }
        function F(e, t) {
            var n = t.getRootNode && t.getRootNode();
            if (e.contains(t)) return !0;
            if (n && r(n)) {
                var i = t;
                do {
                    if (i && e.isSameNode(i)) return !0;
                    i = i.parentNode || i.host;
                } while (i);
            }
            return !1;
        }
        function R(e) {
            return Object.assign({}, e, { left: e.x, top: e.y, right: e.x + e.width, bottom: e.y + e.height });
        }
        function z(e, i, r) {
            return i === P
                ? R(
                      (function (e, n) {
                          var i = t(e),
                              r = f(e),
                              s = i.visualViewport,
                              a = r.clientWidth,
                              o = r.clientHeight,
                              l = 0,
                              u = 0;
                          if (s) {
                              (a = s.width), (o = s.height);
                              var d = c();
                              (d || (!d && "fixed" === n)) && ((l = s.offsetLeft), (u = s.offsetTop));
                          }
                          return { width: a, height: o, x: l + p(e), y: u };
                      })(e, r)
                  )
                : n(i)
                  ? (function (e, t) {
                        var n = u(e, !1, "fixed" === t);
                        return (
                            (n.top = n.top + e.clientTop),
                            (n.left = n.left + e.clientLeft),
                            (n.bottom = n.top + e.clientHeight),
                            (n.right = n.left + e.clientWidth),
                            (n.width = e.clientWidth),
                            (n.height = e.clientHeight),
                            (n.x = n.left),
                            (n.y = n.top),
                            n
                        );
                    })(i, r)
                  : R(
                        (function (e) {
                            var t,
                                n = f(e),
                                i = d(e),
                                r = null == (t = e.ownerDocument) ? void 0 : t.body,
                                a = s(n.scrollWidth, n.clientWidth, r ? r.scrollWidth : 0, r ? r.clientWidth : 0),
                                o = s(n.scrollHeight, n.clientHeight, r ? r.scrollHeight : 0, r ? r.clientHeight : 0),
                                l = -i.scrollLeft + p(e),
                                c = -i.scrollTop;
                            return (
                                "rtl" === m(r || n).direction && (l += s(n.clientWidth, r ? r.clientWidth : 0) - a),
                                { width: a, height: o, x: l, y: c }
                            );
                        })(f(e))
                    );
        }
        function B(e, t, r, o) {
            var l =
                    "clippingParents" === t
                        ? (function (e) {
                              var t = _(b(e)),
                                  r = ["absolute", "fixed"].indexOf(m(e).position) >= 0 && i(e) ? M(e) : e;
                              return n(r)
                                  ? t.filter(function (e) {
                                        return n(e) && F(e, r) && "body" !== h(e);
                                    })
                                  : [];
                          })(e)
                        : [].concat(t),
                c = [].concat(l, [r]),
                u = c[0],
                d = c.reduce(
                    function (t, n) {
                        var i = z(e, n, o);
                        return (
                            (t.top = s(i.top, t.top)),
                            (t.right = a(i.right, t.right)),
                            (t.bottom = a(i.bottom, t.bottom)),
                            (t.left = s(i.left, t.left)),
                            t
                        );
                    },
                    z(e, u, o)
                );
            return (d.width = d.right - d.left), (d.height = d.bottom - d.top), (d.x = d.left), (d.y = d.top), d;
        }
        function V(e) {
            return e.split("-")[0];
        }
        function W(e) {
            return e.split("-")[1];
        }
        function U(e) {
            return ["top", "bottom"].indexOf(e) >= 0 ? "x" : "y";
        }
        function q(e) {
            var t,
                n = e.reference,
                i = e.element,
                r = e.placement,
                s = r ? V(r) : null,
                a = r ? W(r) : null,
                o = n.x + n.width / 2 - i.width / 2,
                l = n.y + n.height / 2 - i.height / 2;
            switch (s) {
                case S:
                    t = { x: o, y: n.y - i.height };
                    break;
                case A:
                    t = { x: o, y: n.y + n.height };
                    break;
                case L:
                    t = { x: n.x + n.width, y: l };
                    break;
                case T:
                    t = { x: n.x - i.width, y: l };
                    break;
                default:
                    t = { x: n.x, y: n.y };
            }
            var c = s ? U(s) : null;
            if (null != c) {
                var u = "y" === c ? "height" : "width";
                switch (a) {
                    case E:
                        t[c] = t[c] - (n[u] / 2 - i[u] / 2);
                        break;
                    case O:
                        t[c] = t[c] + (n[u] / 2 - i[u] / 2);
                }
            }
            return t;
        }
        function $(e) {
            return Object.assign({}, { top: 0, right: 0, bottom: 0, left: 0 }, e);
        }
        function X(e, t) {
            return t.reduce(function (t, n) {
                return (t[n] = e), t;
            }, {});
        }
        function G(e, t) {
            void 0 === t && (t = {});
            var i = t,
                r = i.placement,
                s = void 0 === r ? e.placement : r,
                a = i.strategy,
                o = void 0 === a ? e.strategy : a,
                l = i.boundary,
                c = void 0 === l ? "clippingParents" : l,
                d = i.rootBoundary,
                h = void 0 === d ? P : d,
                p = i.elementContext,
                m = void 0 === p ? Y : p,
                g = i.altBoundary,
                v = void 0 !== g && g,
                y = i.padding,
                b = void 0 === y ? 0 : y,
                x = $("number" != typeof b ? b : X(b, D)),
                _ = m === Y ? "reference" : Y,
                w = e.rects.popper,
                k = e.elements[v ? _ : m],
                M = B(n(k) ? k : k.contextElement || f(e.elements.popper), c, h, o),
                T = u(e.elements.reference),
                C = q({ reference: T, element: w, strategy: "absolute", placement: s }),
                E = R(Object.assign({}, w, C)),
                O = m === Y ? E : T,
                I = {
                    top: M.top - O.top + x.top,
                    bottom: O.bottom - M.bottom + x.bottom,
                    left: M.left - O.left + x.left,
                    right: O.right - M.right + x.right,
                },
                N = e.modifiersData.offset;
            if (m === Y && N) {
                var H = N[s];
                Object.keys(I).forEach(function (e) {
                    var t = [L, A].indexOf(e) >= 0 ? 1 : -1,
                        n = [S, A].indexOf(e) >= 0 ? "y" : "x";
                    I[e] += H[n] * t;
                });
            }
            return I;
        }
        var Z = { placement: "bottom", modifiers: [], strategy: "absolute" };
        function K() {
            for (var e = arguments.length, t = new Array(e), n = 0; n < e; n++) t[n] = arguments[n];
            return !t.some(function (e) {
                return !(e && "function" == typeof e.getBoundingClientRect);
            });
        }
        function J(e) {
            void 0 === e && (e = {});
            var t = e,
                i = t.defaultModifiers,
                r = void 0 === i ? [] : i,
                s = t.defaultOptions,
                a = void 0 === s ? Z : s;
            return function (e, t, i) {
                void 0 === i && (i = a);
                var s,
                    o,
                    l = {
                        placement: "bottom",
                        orderedModifiers: [],
                        options: Object.assign({}, Z, a),
                        modifiersData: {},
                        elements: { reference: e, popper: t },
                        attributes: {},
                        styles: {},
                    },
                    c = [],
                    u = !1,
                    d = {
                        state: l,
                        setOptions: function (i) {
                            var s = "function" == typeof i ? i(l.options) : i;
                            h(),
                                (l.options = Object.assign({}, a, l.options, s)),
                                (l.scrollParents = {
                                    reference: n(e) ? _(e) : e.contextElement ? _(e.contextElement) : [],
                                    popper: _(t),
                                });
                            var o,
                                u,
                                f = (function (e) {
                                    var t = j(e);
                                    return H.reduce(function (e, n) {
                                        return e.concat(
                                            t.filter(function (e) {
                                                return e.phase === n;
                                            })
                                        );
                                    }, []);
                                })(
                                    ((o = [].concat(r, l.options.modifiers)),
                                    (u = o.reduce(function (e, t) {
                                        var n = e[t.name];
                                        return (
                                            (e[t.name] = n
                                                ? Object.assign({}, n, t, {
                                                      options: Object.assign({}, n.options, t.options),
                                                      data: Object.assign({}, n.data, t.data),
                                                  })
                                                : t),
                                            e
                                        );
                                    }, {})),
                                    Object.keys(u).map(function (e) {
                                        return u[e];
                                    }))
                                );
                            return (
                                (l.orderedModifiers = f.filter(function (e) {
                                    return e.enabled;
                                })),
                                l.orderedModifiers.forEach(function (e) {
                                    var t = e.name,
                                        n = e.options,
                                        i = void 0 === n ? {} : n,
                                        r = e.effect;
                                    if ("function" == typeof r) {
                                        var s = r({ state: l, name: t, instance: d, options: i }),
                                            a = function () {};
                                        c.push(s || a);
                                    }
                                }),
                                d.update()
                            );
                        },
                        forceUpdate: function () {
                            if (!u) {
                                var e = l.elements,
                                    t = e.reference,
                                    n = e.popper;
                                if (K(t, n)) {
                                    (l.rects = { reference: v(t, M(n), "fixed" === l.options.strategy), popper: y(n) }),
                                        (l.reset = !1),
                                        (l.placement = l.options.placement),
                                        l.orderedModifiers.forEach(function (e) {
                                            return (l.modifiersData[e.name] = Object.assign({}, e.data));
                                        });
                                    for (var i = 0; i < l.orderedModifiers.length; i++)
                                        if (!0 !== l.reset) {
                                            var r = l.orderedModifiers[i],
                                                s = r.fn,
                                                a = r.options,
                                                o = void 0 === a ? {} : a,
                                                c = r.name;
                                            "function" == typeof s &&
                                                (l = s({ state: l, options: o, name: c, instance: d }) || l);
                                        } else (l.reset = !1), (i = -1);
                                }
                            }
                        },
                        update:
                            ((s = function () {
                                return new Promise(function (e) {
                                    d.forceUpdate(), e(l);
                                });
                            }),
                            function () {
                                return (
                                    o ||
                                        (o = new Promise(function (e) {
                                            Promise.resolve().then(function () {
                                                (o = void 0), e(s());
                                            });
                                        })),
                                    o
                                );
                            }),
                        destroy: function () {
                            h(), (u = !0);
                        },
                    };
                if (!K(e, t)) return d;
                function h() {
                    c.forEach(function (e) {
                        return e();
                    }),
                        (c = []);
                }
                return (
                    d.setOptions(i).then(function (e) {
                        !u && i.onFirstUpdate && i.onFirstUpdate(e);
                    }),
                    d
                );
            };
        }
        var Q = { passive: !0 };
        var ee = {
            name: "eventListeners",
            enabled: !0,
            phase: "write",
            fn: function () {},
            effect: function (e) {
                var n = e.state,
                    i = e.instance,
                    r = e.options,
                    s = r.scroll,
                    a = void 0 === s || s,
                    o = r.resize,
                    l = void 0 === o || o,
                    c = t(n.elements.popper),
                    u = [].concat(n.scrollParents.reference, n.scrollParents.popper);
                return (
                    a &&
                        u.forEach(function (e) {
                            e.addEventListener("scroll", i.update, Q);
                        }),
                    l && c.addEventListener("resize", i.update, Q),
                    function () {
                        a &&
                            u.forEach(function (e) {
                                e.removeEventListener("scroll", i.update, Q);
                            }),
                            l && c.removeEventListener("resize", i.update, Q);
                    }
                );
            },
            data: {},
        };
        var te = {
                name: "popperOffsets",
                enabled: !0,
                phase: "read",
                fn: function (e) {
                    var t = e.state,
                        n = e.name;
                    t.modifiersData[n] = q({
                        reference: t.rects.reference,
                        element: t.rects.popper,
                        strategy: "absolute",
                        placement: t.placement,
                    });
                },
                data: {},
            },
            ne = { top: "auto", right: "auto", bottom: "auto", left: "auto" };
        function ie(e) {
            var n,
                i = e.popper,
                r = e.popperRect,
                s = e.placement,
                a = e.variation,
                l = e.offsets,
                c = e.position,
                u = e.gpuAcceleration,
                d = e.adaptive,
                h = e.roundOffsets,
                p = e.isFixed,
                g = l.x,
                v = void 0 === g ? 0 : g,
                y = l.y,
                b = void 0 === y ? 0 : y,
                x = "function" == typeof h ? h({ x: v, y: b }) : { x: v, y: b };
            (v = x.x), (b = x.y);
            var _ = l.hasOwnProperty("x"),
                w = l.hasOwnProperty("y"),
                k = T,
                C = S,
                D = window;
            if (d) {
                var E = M(i),
                    P = "clientHeight",
                    Y = "clientWidth";
                if (
                    (E === t(i) &&
                        "static" !== m((E = f(i))).position &&
                        "absolute" === c &&
                        ((P = "scrollHeight"), (Y = "scrollWidth")),
                    s === S || ((s === T || s === L) && a === O))
                )
                    (C = A),
                        (b -= (p && E === D && D.visualViewport ? D.visualViewport.height : E[P]) - r.height),
                        (b *= u ? 1 : -1);
                if (s === T || ((s === S || s === A) && a === O))
                    (k = L),
                        (v -= (p && E === D && D.visualViewport ? D.visualViewport.width : E[Y]) - r.width),
                        (v *= u ? 1 : -1);
            }
            var I,
                N = Object.assign({ position: c }, d && ne),
                H =
                    !0 === h
                        ? (function (e, t) {
                              var n = e.x,
                                  i = e.y,
                                  r = t.devicePixelRatio || 1;
                              return { x: o(n * r) / r || 0, y: o(i * r) / r || 0 };
                          })({ x: v, y: b }, t(i))
                        : { x: v, y: b };
            return (
                (v = H.x),
                (b = H.y),
                u
                    ? Object.assign(
                          {},
                          N,
                          (((I = {})[C] = w ? "0" : ""),
                          (I[k] = _ ? "0" : ""),
                          (I.transform =
                              (D.devicePixelRatio || 1) <= 1
                                  ? "translate(" + v + "px, " + b + "px)"
                                  : "translate3d(" + v + "px, " + b + "px, 0)"),
                          I)
                      )
                    : Object.assign(
                          {},
                          N,
                          (((n = {})[C] = w ? b + "px" : ""), (n[k] = _ ? v + "px" : ""), (n.transform = ""), n)
                      )
            );
        }
        var re = {
            name: "computeStyles",
            enabled: !0,
            phase: "beforeWrite",
            fn: function (e) {
                var t = e.state,
                    n = e.options,
                    i = n.gpuAcceleration,
                    r = void 0 === i || i,
                    s = n.adaptive,
                    a = void 0 === s || s,
                    o = n.roundOffsets,
                    l = void 0 === o || o,
                    c = {
                        placement: V(t.placement),
                        variation: W(t.placement),
                        popper: t.elements.popper,
                        popperRect: t.rects.popper,
                        gpuAcceleration: r,
                        isFixed: "fixed" === t.options.strategy,
                    };
                null != t.modifiersData.popperOffsets &&
                    (t.styles.popper = Object.assign(
                        {},
                        t.styles.popper,
                        ie(
                            Object.assign({}, c, {
                                offsets: t.modifiersData.popperOffsets,
                                position: t.options.strategy,
                                adaptive: a,
                                roundOffsets: l,
                            })
                        )
                    )),
                    null != t.modifiersData.arrow &&
                        (t.styles.arrow = Object.assign(
                            {},
                            t.styles.arrow,
                            ie(
                                Object.assign({}, c, {
                                    offsets: t.modifiersData.arrow,
                                    position: "absolute",
                                    adaptive: !1,
                                    roundOffsets: l,
                                })
                            )
                        )),
                    (t.attributes.popper = Object.assign({}, t.attributes.popper, {
                        "data-popper-placement": t.placement,
                    }));
            },
            data: {},
        };
        var se = {
            name: "applyStyles",
            enabled: !0,
            phase: "write",
            fn: function (e) {
                var t = e.state;
                Object.keys(t.elements).forEach(function (e) {
                    var n = t.styles[e] || {},
                        r = t.attributes[e] || {},
                        s = t.elements[e];
                    i(s) &&
                        h(s) &&
                        (Object.assign(s.style, n),
                        Object.keys(r).forEach(function (e) {
                            var t = r[e];
                            !1 === t ? s.removeAttribute(e) : s.setAttribute(e, !0 === t ? "" : t);
                        }));
                });
            },
            effect: function (e) {
                var t = e.state,
                    n = {
                        popper: { position: t.options.strategy, left: "0", top: "0", margin: "0" },
                        arrow: { position: "absolute" },
                        reference: {},
                    };
                return (
                    Object.assign(t.elements.popper.style, n.popper),
                    (t.styles = n),
                    t.elements.arrow && Object.assign(t.elements.arrow.style, n.arrow),
                    function () {
                        Object.keys(t.elements).forEach(function (e) {
                            var r = t.elements[e],
                                s = t.attributes[e] || {},
                                a = Object.keys(t.styles.hasOwnProperty(e) ? t.styles[e] : n[e]).reduce(function (
                                    e,
                                    t
                                ) {
                                    return (e[t] = ""), e;
                                }, {});
                            i(r) &&
                                h(r) &&
                                (Object.assign(r.style, a),
                                Object.keys(s).forEach(function (e) {
                                    r.removeAttribute(e);
                                }));
                        });
                    }
                );
            },
            requires: ["computeStyles"],
        };
        var ae = {
                name: "offset",
                enabled: !0,
                phase: "main",
                requires: ["popperOffsets"],
                fn: function (e) {
                    var t = e.state,
                        n = e.options,
                        i = e.name,
                        r = n.offset,
                        s = void 0 === r ? [0, 0] : r,
                        a = N.reduce(function (e, n) {
                            return (
                                (e[n] = (function (e, t, n) {
                                    var i = V(e),
                                        r = [T, S].indexOf(i) >= 0 ? -1 : 1,
                                        s = "function" == typeof n ? n(Object.assign({}, t, { placement: e })) : n,
                                        a = s[0],
                                        o = s[1];
                                    return (
                                        (a = a || 0),
                                        (o = (o || 0) * r),
                                        [T, L].indexOf(i) >= 0 ? { x: o, y: a } : { x: a, y: o }
                                    );
                                })(n, t.rects, s)),
                                e
                            );
                        }, {}),
                        o = a[t.placement],
                        l = o.x,
                        c = o.y;
                    null != t.modifiersData.popperOffsets &&
                        ((t.modifiersData.popperOffsets.x += l), (t.modifiersData.popperOffsets.y += c)),
                        (t.modifiersData[i] = a);
                },
            },
            oe = { left: "right", right: "left", bottom: "top", top: "bottom" };
        function le(e) {
            return e.replace(/left|right|bottom|top/g, function (e) {
                return oe[e];
            });
        }
        var ce = { start: "end", end: "start" };
        function ue(e) {
            return e.replace(/start|end/g, function (e) {
                return ce[e];
            });
        }
        function de(e, t) {
            void 0 === t && (t = {});
            var n = t,
                i = n.placement,
                r = n.boundary,
                s = n.rootBoundary,
                a = n.padding,
                o = n.flipVariations,
                l = n.allowedAutoPlacements,
                c = void 0 === l ? N : l,
                u = W(i),
                d = u
                    ? o
                        ? I
                        : I.filter(function (e) {
                              return W(e) === u;
                          })
                    : D,
                h = d.filter(function (e) {
                    return c.indexOf(e) >= 0;
                });
            0 === h.length && (h = d);
            var f = h.reduce(function (t, n) {
                return (t[n] = G(e, { placement: n, boundary: r, rootBoundary: s, padding: a })[V(n)]), t;
            }, {});
            return Object.keys(f).sort(function (e, t) {
                return f[e] - f[t];
            });
        }
        var he = {
            name: "flip",
            enabled: !0,
            phase: "main",
            fn: function (e) {
                var t = e.state,
                    n = e.options,
                    i = e.name;
                if (!t.modifiersData[i]._skip) {
                    for (
                        var r = n.mainAxis,
                            s = void 0 === r || r,
                            a = n.altAxis,
                            o = void 0 === a || a,
                            l = n.fallbackPlacements,
                            c = n.padding,
                            u = n.boundary,
                            d = n.rootBoundary,
                            h = n.altBoundary,
                            f = n.flipVariations,
                            p = void 0 === f || f,
                            m = n.allowedAutoPlacements,
                            g = t.options.placement,
                            v = V(g),
                            y =
                                l ||
                                (v === g || !p
                                    ? [le(g)]
                                    : (function (e) {
                                          if (V(e) === C) return [];
                                          var t = le(e);
                                          return [ue(e), t, ue(t)];
                                      })(g)),
                            b = [g].concat(y).reduce(function (e, n) {
                                return e.concat(
                                    V(n) === C
                                        ? de(t, {
                                              placement: n,
                                              boundary: u,
                                              rootBoundary: d,
                                              padding: c,
                                              flipVariations: p,
                                              allowedAutoPlacements: m,
                                          })
                                        : n
                                );
                            }, []),
                            x = t.rects.reference,
                            _ = t.rects.popper,
                            w = new Map(),
                            k = !0,
                            M = b[0],
                            D = 0;
                        D < b.length;
                        D++
                    ) {
                        var O = b[D],
                            P = V(O),
                            Y = W(O) === E,
                            I = [S, A].indexOf(P) >= 0,
                            N = I ? "width" : "height",
                            H = G(t, { placement: O, boundary: u, rootBoundary: d, altBoundary: h, padding: c }),
                            j = I ? (Y ? L : T) : Y ? A : S;
                        x[N] > _[N] && (j = le(j));
                        var F = le(j),
                            R = [];
                        if (
                            (s && R.push(H[P] <= 0),
                            o && R.push(H[j] <= 0, H[F] <= 0),
                            R.every(function (e) {
                                return e;
                            }))
                        ) {
                            (M = O), (k = !1);
                            break;
                        }
                        w.set(O, R);
                    }
                    if (k)
                        for (
                            var z = function (e) {
                                    var t = b.find(function (t) {
                                        var n = w.get(t);
                                        if (n)
                                            return n.slice(0, e).every(function (e) {
                                                return e;
                                            });
                                    });
                                    if (t) return (M = t), "break";
                                },
                                B = p ? 3 : 1;
                            B > 0;
                            B--
                        ) {
                            if ("break" === z(B)) break;
                        }
                    t.placement !== M && ((t.modifiersData[i]._skip = !0), (t.placement = M), (t.reset = !0));
                }
            },
            requiresIfExists: ["offset"],
            data: { _skip: !1 },
        };
        function fe(e, t, n) {
            return s(e, a(t, n));
        }
        var pe = {
            name: "preventOverflow",
            enabled: !0,
            phase: "main",
            fn: function (e) {
                var t = e.state,
                    n = e.options,
                    i = e.name,
                    r = n.mainAxis,
                    o = void 0 === r || r,
                    l = n.altAxis,
                    c = void 0 !== l && l,
                    u = n.boundary,
                    d = n.rootBoundary,
                    h = n.altBoundary,
                    f = n.padding,
                    p = n.tether,
                    m = void 0 === p || p,
                    g = n.tetherOffset,
                    v = void 0 === g ? 0 : g,
                    b = G(t, { boundary: u, rootBoundary: d, padding: f, altBoundary: h }),
                    x = V(t.placement),
                    _ = W(t.placement),
                    w = !_,
                    k = U(x),
                    C = "x" === k ? "y" : "x",
                    D = t.modifiersData.popperOffsets,
                    O = t.rects.reference,
                    P = t.rects.popper,
                    Y = "function" == typeof v ? v(Object.assign({}, t.rects, { placement: t.placement })) : v,
                    I =
                        "number" == typeof Y
                            ? { mainAxis: Y, altAxis: Y }
                            : Object.assign({ mainAxis: 0, altAxis: 0 }, Y),
                    N = t.modifiersData.offset ? t.modifiersData.offset[t.placement] : null,
                    H = { x: 0, y: 0 };
                if (D) {
                    if (o) {
                        var j,
                            F = "y" === k ? S : T,
                            R = "y" === k ? A : L,
                            z = "y" === k ? "height" : "width",
                            B = D[k],
                            q = B + b[F],
                            $ = B - b[R],
                            X = m ? -P[z] / 2 : 0,
                            Z = _ === E ? O[z] : P[z],
                            K = _ === E ? -P[z] : -O[z],
                            J = t.elements.arrow,
                            Q = m && J ? y(J) : { width: 0, height: 0 },
                            ee = t.modifiersData["arrow#persistent"]
                                ? t.modifiersData["arrow#persistent"].padding
                                : { top: 0, right: 0, bottom: 0, left: 0 },
                            te = ee[F],
                            ne = ee[R],
                            ie = fe(0, O[z], Q[z]),
                            re = w ? O[z] / 2 - X - ie - te - I.mainAxis : Z - ie - te - I.mainAxis,
                            se = w ? -O[z] / 2 + X + ie + ne + I.mainAxis : K + ie + ne + I.mainAxis,
                            ae = t.elements.arrow && M(t.elements.arrow),
                            oe = ae ? ("y" === k ? ae.clientTop || 0 : ae.clientLeft || 0) : 0,
                            le = null != (j = null == N ? void 0 : N[k]) ? j : 0,
                            ce = B + se - le,
                            ue = fe(m ? a(q, B + re - le - oe) : q, B, m ? s($, ce) : $);
                        (D[k] = ue), (H[k] = ue - B);
                    }
                    if (c) {
                        var de,
                            he = "x" === k ? S : T,
                            pe = "x" === k ? A : L,
                            me = D[C],
                            ge = "y" === C ? "height" : "width",
                            ve = me + b[he],
                            ye = me - b[pe],
                            be = -1 !== [S, T].indexOf(x),
                            xe = null != (de = null == N ? void 0 : N[C]) ? de : 0,
                            _e = be ? ve : me - O[ge] - P[ge] - xe + I.altAxis,
                            we = be ? me + O[ge] + P[ge] - xe - I.altAxis : ye,
                            ke =
                                m && be
                                    ? (function (e, t, n) {
                                          var i = fe(e, t, n);
                                          return i > n ? n : i;
                                      })(_e, me, we)
                                    : fe(m ? _e : ve, me, m ? we : ye);
                        (D[C] = ke), (H[C] = ke - me);
                    }
                    t.modifiersData[i] = H;
                }
            },
            requiresIfExists: ["offset"],
        };
        var me = {
            name: "arrow",
            enabled: !0,
            phase: "main",
            fn: function (e) {
                var t,
                    n = e.state,
                    i = e.name,
                    r = e.options,
                    s = n.elements.arrow,
                    a = n.modifiersData.popperOffsets,
                    o = V(n.placement),
                    l = U(o),
                    c = [T, L].indexOf(o) >= 0 ? "height" : "width";
                if (s && a) {
                    var u = (function (e, t) {
                            return $(
                                "number" !=
                                    typeof (e =
                                        "function" == typeof e
                                            ? e(Object.assign({}, t.rects, { placement: t.placement }))
                                            : e)
                                    ? e
                                    : X(e, D)
                            );
                        })(r.padding, n),
                        d = y(s),
                        h = "y" === l ? S : T,
                        f = "y" === l ? A : L,
                        p = n.rects.reference[c] + n.rects.reference[l] - a[l] - n.rects.popper[c],
                        m = a[l] - n.rects.reference[l],
                        g = M(s),
                        v = g ? ("y" === l ? g.clientHeight || 0 : g.clientWidth || 0) : 0,
                        b = p / 2 - m / 2,
                        x = u[h],
                        _ = v - d[c] - u[f],
                        w = v / 2 - d[c] / 2 + b,
                        k = fe(x, w, _),
                        C = l;
                    n.modifiersData[i] = (((t = {})[C] = k), (t.centerOffset = k - w), t);
                }
            },
            effect: function (e) {
                var t = e.state,
                    n = e.options.element,
                    i = void 0 === n ? "[data-popper-arrow]" : n;
                null != i &&
                    ("string" != typeof i || (i = t.elements.popper.querySelector(i))) &&
                    F(t.elements.popper, i) &&
                    (t.elements.arrow = i);
            },
            requires: ["popperOffsets"],
            requiresIfExists: ["preventOverflow"],
        };
        function ge(e, t, n) {
            return (
                void 0 === n && (n = { x: 0, y: 0 }),
                {
                    top: e.top - t.height - n.y,
                    right: e.right - t.width + n.x,
                    bottom: e.bottom - t.height + n.y,
                    left: e.left - t.width - n.x,
                }
            );
        }
        function ve(e) {
            return [S, L, A, T].some(function (t) {
                return e[t] >= 0;
            });
        }
        var ye = {
                name: "hide",
                enabled: !0,
                phase: "main",
                requiresIfExists: ["preventOverflow"],
                fn: function (e) {
                    var t = e.state,
                        n = e.name,
                        i = t.rects.reference,
                        r = t.rects.popper,
                        s = t.modifiersData.preventOverflow,
                        a = G(t, { elementContext: "reference" }),
                        o = G(t, { altBoundary: !0 }),
                        l = ge(a, i),
                        c = ge(o, r, s),
                        u = ve(l),
                        d = ve(c);
                    (t.modifiersData[n] = {
                        referenceClippingOffsets: l,
                        popperEscapeOffsets: c,
                        isReferenceHidden: u,
                        hasPopperEscaped: d,
                    }),
                        (t.attributes.popper = Object.assign({}, t.attributes.popper, {
                            "data-popper-reference-hidden": u,
                            "data-popper-escaped": d,
                        }));
                },
            },
            be = J({ defaultModifiers: [ee, te, re, se] }),
            xe = [ee, te, re, se, ae, he, pe, me, ye],
            _e = J({ defaultModifiers: xe });
        (e.applyStyles = se),
            (e.arrow = me),
            (e.computeStyles = re),
            (e.createPopper = _e),
            (e.createPopperLite = be),
            (e.defaultModifiers = xe),
            (e.detectOverflow = G),
            (e.eventListeners = ee),
            (e.flip = he),
            (e.hide = ye),
            (e.offset = ae),
            (e.popperGenerator = J),
            (e.popperOffsets = te),
            (e.preventOverflow = pe),
            Object.defineProperty(e, "__esModule", { value: !0 });
    });


