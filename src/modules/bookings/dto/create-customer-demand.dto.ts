import { IsNotEmpty, IsOptional, IsPhoneNumber, IsString, Matches } from 'class-validator';
import { DATETIME_LOCAL_REGEX } from 'src/common/helpers/constants';


export class CreateCustomerDemandDto {
    @IsString()
    @IsNotEmpty()
    customer_name: string;

    @IsPhoneNumber('VN')
    customer_phone: string;

    @IsOptional()
    @IsPhoneNumber('VN')
    referrer_phone?: string;

    @IsString()
    @Matches(DATETIME_LOCAL_REGEX, {
        message: 'viewing_at phải có dạng YYYY-MM-DDTHH:mm',
    })
    viewing_at: string;

    @IsString()
    @IsOptional()
    customer_note?: string;
}
