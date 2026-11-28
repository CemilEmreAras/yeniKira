import { useTranslation } from 'react-i18next'
import SEO from '../components/SEO'
import LegalLayout from '../components/LegalLayout'

function Terms() {
  const { t } = useTranslation()

  return (
    <>
      <SEO
        title={t('seo.terms.title')}
        description={t('seo.terms.description')}
        keywords={t('seo.terms.keywords')}
      />
      <LegalLayout title={t('termsPage.title')}>

            <section>
              <h2>{t('termsPage.introTitle')}</h2>
              <p>
                {t('termsPage.introText1')}
              </p>
              <p>
                {t('termsPage.introText2')}
              </p>
              <p>
                {t('termsPage.introText3')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.roleTitle')}</h2>
              <p>
                {t('termsPage.roleText1')}
              </p>
              <p>
                {t('termsPage.roleText2')}
              </p>
              <p>
                {t('termsPage.roleText3')}
              </p>
              <p>
                {t('termsPage.roleText4')}
              </p>
              <p>
                {t('termsPage.roleText5')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.useTitle')}</h2>
              <p>{t('termsPage.useText1')}</p>
              <p>{t('termsPage.useText2')}</p>
              <ul>
                <li>{t('termsPage.useList1')}</li>
                <li>{t('termsPage.useList2')}</li>
                <li>{t('termsPage.useList3')}</li>
                <li>{t('termsPage.useList4')}</li>
              </ul>
              <p>
                {t('termsPage.useText3')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.reservationsTitle')}</h2>
              <p>{t('termsPage.reservationsText1')}</p>
              <p>
                {t('termsPage.reservationsText2')}
              </p>
              <p>{t('termsPage.reservationsText3')}</p>
              <p>
                {t('termsPage.reservationsText4')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.supplierTitle')}</h2>
              <p>
                {t('termsPage.supplierText1')}
              </p>
              <p>
                {t('termsPage.supplierText2')}
              </p>
              <p>
                {t('termsPage.supplierText3')}
              </p>
              <p>
                {t('termsPage.supplierText4')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.pricesTitle')}</h2>
              <p>{t('termsPage.pricesText1')}</p>
              <h3>{t('termsPage.pricesSubTitle1')}</h3>
              <p>{t('termsPage.pricesText2')}</p>
              <p>{t('termsPage.pricesText3')}</p>
              <h3>{t('termsPage.pricesSubTitle2')}</h3>
              <p>{t('termsPage.pricesText4')}</p>
              <p>{t('termsPage.pricesText5')}</p>
              <p>
                {t('termsPage.pricesText6')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.cancellationTitle')}</h2>
              <p>{t('termsPage.cancellationText1')}</p>
              <h3>{t('termsPage.cancellationSubTitle1')}</h3>
              <p>
                {t('termsPage.cancellationText2')}
              </p>
              <h3>{t('termsPage.cancellationSubTitle2')}</h3>
              <p>
                {t('termsPage.cancellationText3')}
              </p>
              <h3>{t('termsPage.cancellationSubTitle3')}</h3>
              <p>
                {t('termsPage.cancellationText4')}
              </p>
              <h3>{t('termsPage.cancellationSubTitle4')}</h3>
              <p>
                {t('termsPage.cancellationText5')}
              </p>
              <h3>{t('termsPage.cancellationSubTitle5')}</h3>
              <p>
                {t('termsPage.cancellationText6')}
              </p>
              <h3>{t('termsPage.cancellationSubTitle6')}</h3>
              <p>
                {t('termsPage.cancellationText7')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.driverTitle')}</h2>
              <p>{t('termsPage.driverText1')}</p>
              <ul>
                <li>{t('termsPage.driverList1')}</li>
                <li>{t('termsPage.driverList2')}</li>
                <li>{t('termsPage.driverList3')}</li>
              </ul>
              <p>
                {t('termsPage.driverText2')}
              </p>
              <p>
                {t('termsPage.driverText3')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.vehicleTitle')}</h2>
              <p>{t('termsPage.vehicleText1')}</p>
              <p>{t('termsPage.vehicleText2')}</p>
              <p>
                {t('termsPage.vehicleText3')}
              </p>
              <p>{t('termsPage.vehicleText4')}</p>
            </section>

            <section>
              <h2>{t('termsPage.insuranceTitle')}</h2>
              <p>{t('termsPage.insuranceText1')}</p>
              <p>{t('termsPage.insuranceText2')}</p>
              <p>{t('termsPage.insuranceText3')}</p>
              <p>{t('termsPage.insuranceText4')}</p>
            </section>

            <section>
              <h2>{t('termsPage.liabilityTitle')}</h2>
              <p>{t('termsPage.liabilityText1')}</p>
              <ul>
                <li>{t('termsPage.liabilityList1')}</li>
                <li>{t('termsPage.liabilityList2')}</li>
                <li>{t('termsPage.liabilityList3')}</li>
              </ul>
              <p>{t('termsPage.liabilityText2')}</p>
            </section>

            <section>
              <h2>{t('termsPage.indemnificationTitle')}</h2>
              <p>
                {t('termsPage.indemnificationText1')}
              </p>
              <ul>
                <li>{t('termsPage.indemnificationList1')}</li>
                <li>{t('termsPage.indemnificationList2')}</li>
                <li>{t('termsPage.indemnificationList3')}</li>
                <li>{t('termsPage.indemnificationList4')}</li>
              </ul>
              <p>{t('termsPage.indemnificationText2')}</p>
            </section>

            <section>
              <h2>{t('termsPage.partnershipTitle')}</h2>
              <p>
                {t('termsPage.partnershipText1')}
              </p>
              <p>
                {t('termsPage.partnershipText2')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.thirdPartyTitle')}</h2>
              <p>{t('termsPage.thirdPartyText1')}</p>
              <p>{t('termsPage.thirdPartyText2')}</p>
            </section>

            <section>
              <h2>{t('termsPage.ipTitle')}</h2>
              <p>
                {t('termsPage.ipText1')}
              </p>
              <p>{t('termsPage.ipText2')}</p>
            </section>

            <section>
              <h2>{t('termsPage.dataTitle')}</h2>
              <p>
                {t('termsPage.dataText1')}
              </p>
              <p>
                {t('termsPage.dataText2')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.warrantyTitle')}</h2>
              <p>
                {t('termsPage.warrantyText1')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.governingTitle')}</h2>
              <p>
                {t('termsPage.governingText1')}
              </p>
              <p>
                {t('termsPage.governingText2')}
              </p>
            </section>

            <section>
              <h2>{t('termsPage.generalTitle')}</h2>
              <p>{t('termsPage.generalText1')}</p>
              <p>{t('termsPage.generalText2')}</p>
              <p>{t('termsPage.generalText3')}</p>
            </section>

            <section>
              <h2>{t('termsPage.contactTitle')}</h2>
              <p>{t('termsPage.contactText1')}</p>
              <p><a href="mailto:info@hwrental.com">info@hwrental.com</a></p>
            </section>
      </LegalLayout>
    </>
  )
}

export default Terms
